import { Activity, useLayoutEffect } from "react";

import "../src/chat/styles.css";
import { test, expect } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Transcript, type Message } from "../src/chat/index.js";
import { render } from "./render.js";
// Wait for layout, observation, queued scroll events and the resulting paint.
const wait = async () => {
  for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
};
const rows = Array.from({ length: 24 }, (_, i): Message => ({
  id: String(i),
  author: "assistant",
  parts: [{ type: "text", text: "Example " + i }],
}));
function Preview({ height }: { height: number }) {
  useLayoutEffect(() => {
    // A child can force the browser to clamp scrollTop before the transcript runs its layout effect.
    void document.body.offsetHeight;
  });
  return <div id="preview" style={{ height }} />;
}
const show = (paused: boolean, height: number, prefix = "", status: "idle" | "sending" = "idle") => (
  <Transcript
    status={status}
    followPaused={paused}
    messages={prefix ? rows.map((m) => ({ ...m, id: prefix + m.id })) : rows}
    renderPart={(_, m) =>
      m.id === prefix + "23" ? (
        <>
          <button id="choice">Choose</button>
          <Preview height={height} />
        </>
      ) : undefined
    }
  />
);
const view = () => document.querySelector<HTMLElement>(".aq-transcript")!;
const choice = () => document.querySelector<HTMLButtonElement>("#choice")!;
const position = () => choice().getBoundingClientRect().top - view().getBoundingClientRect().top;
const end = () => view().scrollHeight - view().scrollTop - view().clientHeight;
const latest = () => document.querySelector(".aq-latest");
async function start() {
  const screen = await render(show(false, 190));
  await wait();
  choice().focus({ preventScroll: true });
  const initial = position();
  const check = () => {
    expect(Math.abs(position() - initial)).toBeLessThanOrEqual(1);
    expect(document.activeElement).toBe(choice());
  };
  return { ...screen, check };
}
for (const width of [375, 960])
  test("the choice stays still during collapse and growth at width " + width, async () => {
    await page.viewport(width, 800);
    const { rerender, check } = await start();
    await rerender(show(true, 10));
    check();
    await wait();
    check();
    expect(latest()).toBeNull();
    await rerender(show(true, 390, "", "sending"));
    await wait();
    check();
    expect(latest()).not.toBeNull();
    expect(end()).toBeGreaterThan(195);
    await rerender(show(true, 10));
    await wait();
    check();
    expect(latest()).toBeNull();
    await rerender(show(false, 10));
    await wait();
    expect(end()).toBeLessThan(2);
    expect(view().firstElementChild!.getBoundingClientRect().height).toBeCloseTo(
      view().querySelector(".aq-turns")!.getBoundingClientRect().height,
      0,
    );
  });
test("manual up during pause survives release, new growth and keyboard return", async () => {
  // Keyboard scrolling can reach the end tolerance before the browser delivers the last scroll event.
  async function scrollWithKey(key: "{PageUp}" | "{End}") {
    const finished = new Promise((resolve) => view().addEventListener("scrollend", resolve, { once: true }));
    await userEvent.keyboard(key);
    await finished;
  }
  const { rerender } = await start();
  await rerender(show(true, 390));
  await wait();
  view().focus({ preventScroll: true });
  await scrollWithKey("{PageUp}");
  await expect.poll(() => end()).toBeGreaterThan(375);
  await wait();
  const before = view().scrollTop;
  await rerender(show(false, 420));
  await wait();
  expect(view().scrollTop).toBeCloseTo(before, 0);
  expect(latest()).not.toBeNull();
  await scrollWithKey("{End}");
  await expect.poll(end).toBeLessThan(3);
  await expect.poll(latest).toBeNull();
  await rerender(show(false, 540));
  await wait();
  expect(end()).toBeLessThan(3);
});
test("an explicit jump reaches the end once and releasing the pause resumes following", async () => {
  const { rerender } = await start();
  await rerender(show(true, 390));
  await wait();
  await userEvent.click(page.getByRole("button", { name: "Jump to latest" }));
  await wait();
  expect(document.activeElement).toBe(view());
  expect(end()).toBeLessThan(3);
  await rerender(show(true, 490));
  await wait();
  expect(end()).toBeCloseTo(100, 0);
  await rerender(show(false, 490));
  await wait();
  expect(end()).toBeLessThan(3);
});
test("switching conversations or unmounting clears the old reservation", async () => {
  const { rerender, unmount } = await start();
  await rerender(show(true, 10));
  await wait();
  view().scrollTop = 10;
  await wait();
  await rerender(show(true, 110, "new"));
  await wait();
  expect(end()).toBeLessThan(3);
  expect(latest()).toBeNull();
  const outer = view().firstElementChild as HTMLElement;
  await unmount();
  expect(outer.style.minBlockSize).toBe("");
});
test("resizing and repeated changes below the decision show Jump only for real content", async () => {
  const { rerender, check } = await start();
  await rerender(show(true, 25));
  await wait();
  check();
  view().style.maxBlockSize = "300px";
  await wait();
  check();
  for (const height of [410, 15, 480, 10]) {
    document.querySelector<HTMLElement>("#preview")!.style.height = height + "px";
    await wait();
    check();
    expect(Boolean(latest())).toBe(height > 190);
  }
});
test("scroll up immediately before releasing the pause", async () => {
  const { rerender } = await start();
  await rerender(show(true, 390));
  await wait();
  const before = view().scrollTop - 120;
  view().scrollTop = before;
  await rerender(show(false, 420));
  await wait();
  expect(view().scrollTop).toBeCloseTo(before, 0);
});
test("a jump reserves space for another immediate collapse", async () => {
  const { rerender } = await start();
  await rerender(show(true, 270));
  await wait();
  await userEvent.click(page.getByRole("button", { name: "Jump to latest" }));
  await wait();
  const chosen = position();
  await rerender(show(true, 10));
  await wait();
  expect(Math.abs(position() - chosen)).toBeLessThanOrEqual(1);
});
test("return to end immediately before release opts back in", async () => {
  const { rerender } = await start();
  await rerender(show(true, 390));
  await wait();
  view().scrollTop = 100;
  await wait();
  view().scrollTop = view().scrollHeight;
  await rerender(show(false, 390));
  await wait();
  await rerender(show(false, 480));
  await wait();
  expect(end()).toBeLessThan(3);
});
test("prepending while paused preserves the earlier reading anchor", async () => {
  const renderRows = (messages: Message[]) => <Transcript messages={messages} followPaused />;
  const { rerender } = await render(renderRows(rows));
  await wait();
  view().scrollTop = 150;
  await wait();
  const top = () => view().querySelector('[data-key="4"]')!.getBoundingClientRect().top;
  const before = top();
  await rerender(renderRows([...rows.map((m) => ({ ...m, id: "old" + m.id })), ...rows]));
  await wait();
  expect(Math.abs(top() - before)).toBeLessThanOrEqual(1);
});
function scene(key: string, hidden: boolean, height: number, paused = true) {
  return (
    <Activity mode={hidden ? "hidden" : "visible"}>
      <div key={key}>{show(paused, height)}</div>
    </Activity>
  );
}
for (const hidden of [true, false])
  test("keyed switch with identical message IDs, hidden=" + hidden, async () => {
    const { rerender } = await render(scene("A", false, 190));
    await wait();
    const old = view();
    old.scrollTop = 100;
    await wait();
    expect(latest()).not.toBeNull();
    if (hidden) {
      await rerender(scene("A", true, 20));
      await wait();
    }
    await rerender(scene("B", false, 110));
    await wait();
    expect(view()).not.toBe(old);
    expect(old.isConnected).toBe(false);
    expect(end()).toBeLessThan(3);
    expect(latest()).toBeNull();
    const y = position();
    await rerender(scene("B", false, 10));
    await wait();
    expect(Math.abs(position() - y)).toBeLessThanOrEqual(1);
    await rerender(scene("B", false, 190, false));
    await wait();
    expect(end()).toBeLessThan(3);
  });
for (const away of [false, true])
  test("Activity hidden update restores choice and intent, away=" + away, async () => {
    const { rerender } = await render(scene("A", false, 190));
    await wait();
    if (away) {
      view().scrollTop = 100;
      await wait();
    }
    const y = position();
    await rerender(scene("A", true, 190));
    await wait();
    expect(view().clientHeight).toBe(0);
    expect((view().firstElementChild as HTMLElement).style.minBlockSize).toBe("");
    await rerender(scene("A", true, 10));
    await wait();
    await rerender(scene("A", false, 10));
    await wait();
    expect(Math.abs(position() - y)).toBeLessThanOrEqual(1);
    await rerender(scene("A", false, 340));
    await wait();
    expect(Math.abs(position() - y)).toBeLessThanOrEqual(1);
    await rerender(scene("A", false, 340, false));
    await wait();
    if (away) expect(view().scrollTop).toBeCloseTo(100, 0);
    else expect(end()).toBeLessThan(3);
  });

test("scrolling away just before a pause still counts", async () => {
  const { rerender } = await start();
  const before = view().scrollTop - 120;
  view().scrollTop = before;
  await rerender(show(true, 390));
  await wait();
  expect(view().scrollTop).toBeCloseTo(before, 0);
  await rerender(show(false, 410));
  await wait();
  expect(view().scrollTop).toBeCloseTo(before, 0);
});

test("focusing a visible choice during the pause does not opt out of following", async () => {
  const { rerender } = await render(show(true, 190));
  await wait();
  await rerender(show(true, 390));
  await wait();
  choice().focus({ preventScroll: true });
  await rerender(show(false, 420));
  await wait();
  expect(document.activeElement).toBe(choice());
  expect(end()).toBeLessThan(3);
});

test("small upward steps into reserved space still opt out when the preview grows back", async () => {
  const { rerender } = await start();
  await rerender(show(true, 10));
  await wait();
  for (let i = 0; i < 5; i++) {
    view().scrollTop -= 2;
    await wait();
  }
  const before = view().scrollTop;
  await rerender(show(true, 390));
  await wait();
  await rerender(show(false, 390));
  await wait();
  expect(view().scrollTop).toBeCloseTo(before, 0);
});

test("switching conversations on release starts the new history at its end", async () => {
  const { rerender } = await render(show(true, 190));
  await wait();
  view().scrollTop = 10;
  await wait();
  await rerender(show(false, 110, "new"));
  await wait();
  expect(end()).toBeLessThan(3);
  expect(latest()).toBeNull();
});

test("an earlier reader keeps their anchor through a collapse in the same commit as a pause", async () => {
  const { rerender } = await start();
  view().scrollTop -= 40;
  await wait();
  const before = position();
  await rerender(show(true, 10));
  await wait();
  expect(Math.abs(position() - before)).toBeLessThanOrEqual(1);
  await rerender(show(false, 390));
  await wait();
  expect(Math.abs(position() - before)).toBeLessThanOrEqual(1);
});

test("resizing until everything fits clears the jump action even without a scroll event", async () => {
  await start();
  view().scrollTop = 0;
  await wait();
  expect(latest()).not.toBeNull();
  view().style.maxBlockSize = "2000px";
  await wait();
  expect(latest()).toBeNull();
});

test("focusing a choice between a resize and its observation anchors the reader without a scroll event", async () => {
  const { rerender } = await render(show(false, 190));
  await wait();
  const before = position();
  document.querySelector<HTMLElement>("#preview")!.style.height = "390px";
  choice().focus({ preventScroll: true });
  await wait();
  await rerender(show(true, 390));
  await wait();
  view().querySelector<HTMLElement>('[data-key="0"]')!.style.height = "160px";
  await wait();
  expect(Math.abs(position() - before)).toBeLessThanOrEqual(1);
  expect(document.activeElement).toBe(choice());
});

test("a second scroll before pausing replaces the previous reading anchor", async () => {
  const { rerender } = await start();
  view().scrollTop = 300;
  await wait();
  view().scrollTop = 180;
  await rerender(show(true, 390));
  await wait();
  expect(view().scrollTop).toBeCloseTo(180, 0);
});

test("a queued scroll from another conversation cannot override a fresh start", async () => {
  const { rerender } = await render(show(true, 190));
  await wait();
  view().scrollTop = 100;
  await rerender(show(true, 390, "new"));
  await wait();
  expect(end()).toBeLessThan(3);
});

test("a preview that shrinks exactly to the viewport end resumes following", async () => {
  const { rerender } = await start();
  view().scrollTop -= 90;
  await wait();
  await rerender(show(false, 100));
  await wait();
  expect(end()).toBeLessThan(3);
  expect(latest()).toBeNull();
  await rerender(show(false, 200));
  await wait();
  expect(end()).toBeLessThan(3);
});

for (const paused of [false, true]) {
  test("trimming a capped history keeps the visible message, paused=" + paused, async () => {
    const history = (offset: number) => <Transcript messages={rows.slice(offset, offset + 22)} followPaused={paused} />;
    const { rerender } = await render(history(0));
    await wait();
    view().scrollTop = 150;
    await wait();
    const top = () => view().querySelector('[data-key="5"]')!.getBoundingClientRect().top;
    const before = top();
    for (const offset of [1, 2]) {
      await rerender(history(offset));
      await wait();
      expect(Math.abs(top() - before)).toBeLessThanOrEqual(1);
      expect(latest()).not.toBeNull();
    }
  });
}

test("a request during a pause leaves a reader who scrolled back in place", async () => {
  const { rerender } = await render(show(true, 190));
  await wait();
  view().scrollTop = 150;
  await wait();
  await rerender(show(true, 190, "", "sending"));
  await wait();
  await rerender(show(false, 190, "", "sending"));
  await wait();
  expect(view().scrollTop).toBeCloseTo(150, 0);
  expect(latest()).not.toBeNull();
});

for (const mode of ["reading", "paused", "pausing"]) {
  test("trimming a tall, fractional row keeps the visible message while " + mode, async () => {
    const history = (messages: Message[], paused: boolean) => (
      <Transcript
        messages={messages}
        followPaused={paused}
        renderPart={(_, message) => (message.id === "0" ? <div style={{ height: 300.625 }} /> : undefined)}
      />
    );
    const { rerender } = await render(history(rows.slice(0, 23), mode === "paused"));
    await wait();
    if (mode === "reading") {
      view().scrollTop -= 100;
      await wait();
    }
    const top = () => view().querySelector('[data-key="20"]')!.getBoundingClientRect().top;
    const before = top();
    await rerender(history(rows.slice(1), mode !== "reading"));
    await wait();
    expect(Math.abs(top() - before)).toBeLessThanOrEqual(1);
    expect(latest()).not.toBeNull();
    await rerender(<Transcript messages={rows.slice(1)} />);
    await wait();
    expect(end() < 3).toBe(mode !== "reading");
  });
}

test("growth below a choice keeps it still even when another message follows", async () => {
  const history = (height: number) => (
    <Transcript
      messages={rows}
      followPaused
      renderPart={(_, message) =>
        message.id === "22" ? (
          <>
            <button id="choice">Choose</button>
            <Preview height={height} />
          </>
        ) : undefined
      }
    />
  );
  const { rerender } = await render(history(20));
  await wait();
  choice().focus({ preventScroll: true });
  const before = position();
  for (const height of [320, 10]) {
    await rerender(history(height));
    await wait();
    expect(Math.abs(position() - before)).toBeLessThanOrEqual(1);
    expect(document.activeElement).toBe(choice());
  }
});
