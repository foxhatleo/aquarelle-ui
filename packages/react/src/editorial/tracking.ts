import { observeAround, onScrollAround, scrollport } from "./scroll.js";

/** Milliseconds without scrolling after which a jump to a section has ended. */
const settle = 150;
/** The keys that scroll. Others, such as Tab, leave a jump alone. */
const scrolling = /^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/;

/** The section a reader is in: the last heading that has reached the top quarter of the view. */
function sectionInView(headings: HTMLElement[]) {
  const { top, height, offset, range } = scrollport(headings[0]!);
  const inView = headings.filter((heading) => {
    const position = heading.getBoundingClientRect();
    return position.bottom > top && position.top < top + height;
  });
  // Nothing was read yet. This also covers a page without anything to scroll.
  if (offset <= 0) return inView[0];
  const reached = headings.filter((heading) => {
    const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
    return heading.getBoundingClientRect().top - top <= Math.max(margin + 1, height / 4);
  });
  // Short sections at the end never reach the top.
  const atEnd = offset >= range - 1;
  return (atEnd ? inView.at(-1) : undefined) ?? reached.at(-1) ?? inView[0];
}

/** The section that the address names, if it is one of these. */
function addressed(ids: readonly string[], hash: string) {
  try {
    const target = decodeURIComponent(hash.slice(1));
    return ids.find((id) => id === target);
  } catch {
    return undefined;
  }
}

/** The headings that are on the page now, in reading order. */
const shown = (ids: readonly string[]) =>
  ids.flatMap((id) => {
    const heading = document.getElementById(id);
    return heading?.getClientRects().length ? heading : [];
  });

/** A jump to a section. It is over once nothing has scrolled for a moment. */
function createJump(signal: AbortSignal) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  function land() {
    clearTimeout(timer);
    timer = undefined;
  }
  function wait() {
    land();
    timer = setTimeout(land, settle);
  }
  // The reader can move on before the jump is over.
  for (const type of ["wheel", "touchmove", "pointerdown"])
    window.addEventListener(type, land, { signal, passive: true });
  window.addEventListener("keydown", ({ key }) => scrolling.test(key) && land(), { signal });
  signal.addEventListener("abort", land);
  return { wait, running: () => timer !== undefined };
}

export interface Tracking {
  /** The last section the owner supplied or was told about, so that each change is reported once. */
  reported: string | null;
  /** Chosen by a link, the address or the owner. It stays until the reader scrolls. */
  chosen: boolean;
  started: boolean;
  request: (id: string | null) => void;
}

/** Report the section in view as the reader scrolls. */
export function follow(ids: readonly string[], now: Tracking) {
  let hash = window.location.hash;
  let observed: HTMLElement | undefined;
  let incomplete = true;
  let frame = 0;
  const ended = new AbortController();
  const { signal } = ended;
  const jump = createJump(signal);
  function report(id: string | null) {
    if (id === now.reported) return;
    now.reported = id;
    now.request(id);
  }
  function choose(id: string | undefined) {
    if (id === undefined) return;
    now.chosen = true;
    jump.wait();
    report(id);
  }
  function visit() {
    hash = window.location.hash;
    choose(addressed(ids, hash));
  }
  function measure() {
    const found = shown(ids);
    incomplete = found.length < ids.length;
    if (observed !== found[0]) {
      observed = found[0];
      observeAround(observer, observed ?? null);
    }
    const kept = now.chosen && now.reported !== null && ids.includes(now.reported);
    if (!kept && found.length) report(sectionInView(found)?.id ?? null);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  }
  function scrolled() {
    // The browser scrolls to a fragment before it reports the new address, and some routers never report it. An
    // application can also write the reported section to the address, which is no jump.
    if (window.location.hash !== hash) {
      if (addressed(ids, window.location.hash) !== now.reported) visit();
      hash = window.location.hash;
    }
    if (jump.running()) return jump.wait();
    now.chosen = false;
    schedule();
  }
  const observer = new ResizeObserver(schedule);
  observeAround(observer, null);
  const changes = new MutationObserver(() => {
    // A section that arrives in a pane of fixed size resizes nothing that is observed.
    if (incomplete) schedule();
  });
  changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["id"] });
  function resized() {
    // A taller window can move the page, which is not the reader scrolling.
    if (now.chosen) jump.wait();
    schedule();
  }
  const target = addressed(ids, hash);
  // Replacing some sections does not send the reader back to an old address.
  if (!now.started || target === now.reported || !ids.includes(now.reported ?? "")) choose(target);
  now.started = true;
  measure();
  onScrollAround(() => shown(ids)[0], scrolled, signal);
  window.addEventListener("resize", resized, { signal });
  window.addEventListener("hashchange", visit, { signal });
  function end() {
    ended.abort();
    observer.disconnect();
    changes.disconnect();
    cancelAnimationFrame(frame);
  }
  return { choose, end };
}
