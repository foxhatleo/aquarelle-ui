/**
 * The part of the screen in which an element scrolls: the nearest pane that has more to show, or else the page. `offset`
 * is how far it has scrolled, out of `range`.
 */
export function scrollport(element: Element) {
  const { body, documentElement: root } = document;
  // The page takes over the overflow of its body, unless the root element has its own.
  const last = getComputedStyle(root).overflowY === "visible" ? body : root;
  for (let pane: Element | null = element; pane && pane !== last; pane = pane.parentElement) {
    // Hidden overflow in one direction makes the other compute as auto, so check that there is something to scroll.
    if (pane.scrollHeight - pane.clientHeight < 1 || !/auto|scroll/.test(getComputedStyle(pane).overflowY)) continue;
    const top = pane.getBoundingClientRect().top + pane.clientTop;
    const range = pane.scrollHeight - pane.clientHeight;
    return { pane, top, height: pane.clientHeight, offset: pane.scrollTop, range };
  }
  const range = root.scrollHeight - root.clientHeight;
  return { pane: null, top: 0, height: window.innerHeight, offset: window.scrollY, range };
}

/** Report scrolling of the page, or of a pane around the element that `find` returns, until the signal aborts. */
export function onScrollAround(find: () => Element | null | undefined, report: () => void, signal: AbortSignal) {
  function scrolled({ target }: Event) {
    const element = find();
    if (element && target instanceof Node && target.contains(element)) report();
  }
  // Scroll events of a pane do not bubble.
  document.addEventListener("scroll", scrolled, { capture: true, passive: true, signal });
}

/** Observe an element and everything around it, since any of them can be or become the pane that scrolls. */
export function observeAround(observer: ResizeObserver, element: Element | null) {
  observer.disconnect();
  observer.observe(document.body);
  for (let node = element; node; node = node.parentElement) observer.observe(node);
}
