import "../src/chat/styles.css";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Chat, ChatMessage, type ChatPart, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const reply = (...parts: ChatPart[]): Message => ({ id: "answer", author: "assistant", parts });
const heading = () => document.querySelector("summary");
const pixel =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
function blob(type: string) {
  const bytes = Uint8Array.from(atob(pixel.split(",")[1]!), (letter) => letter.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type }));
}

test("reasoning stays closed while it arrives and opens from the keyboard", async () => {
  let more = () => {};
  const stream: ChatStream = async function* () {
    yield { type: "reasoning", text: "Compare both " };
    await new Promise<void>((resolve) => (more = resolve));
    yield { type: "reasoning", text: "stations." };
    yield "South pier is deeper.";
  };
  await render(<Chat stream={stream} />);
  await userEvent.fill(page.getByRole("textbox"), "Which is deeper?");
  await userEvent.keyboard("{Enter}");
  await expect.element(heading()).toHaveTextContent("Reasoning");
  await expect.element(heading()).toBeVisible();
  await expect.element(page.getByText("Compare both")).not.toBeVisible();
  const toggle = heading() as HTMLElement;
  toggle.focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Compare both")).toBeVisible();
  more();
  // More of the reply does not close what the reader opened.
  await expect.element(page.getByText("South pier is deeper.")).toBeVisible();
  await expect.element(page.getByText("Compare both stations.")).toBeVisible();
  expect(document.activeElement).toBe(toggle);
  expect(toggle.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  expect(await commands.audit()).toEqual([]);
});

test("the word for reasoning can be translated and blank reasoning takes no space", async () => {
  const parts: ChatPart[] = [{ type: "reasoning", text: "Kurz überlegt" }];
  const { rerender } = await render(<ChatMessage message={reply(...parts)} labels={{ reasoning: "Überlegung" }} />);
  await expect.element(heading()).toHaveTextContent("Überlegung");
  await rerender(<ChatMessage message={reply({ type: "reasoning", text: " \n" }, { type: "text", text: "16 cm" })} />);
  expect(document.querySelector(".aq-turn")!.childElementCount).toBe(1);
});

test("a file on another site is a link and is never fetched", async () => {
  const href = "https://files.example.org/north-jetty.png";
  await render(
    <ChatMessage message={reply({ type: "file", name: "north-jetty.png", mediaType: "image/png", href })} />,
  );
  const link = page.getByRole("link");
  await expect.element(link).toHaveAccessibleName("north-jetty.png Opens in a new tab");
  await expect.element(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect.element(page.getByText("files.example.org", { exact: true })).toBeVisible();
  expect(document.querySelector("img")).toBeNull();
  expect(performance.getEntriesByName(href)).toHaveLength(0);
  expect(await commands.audit()).toEqual([]);
});

test("a local file downloads under its own name", async () => {
  const href = blob("text/html");
  await render(<ChatMessage message={reply({ type: "file", name: "depths.html", mediaType: "text/html", href })} />);
  const link = page.getByRole("link", { name: "depths.html", exact: true });
  // Opened in a tab, this file could run scripts as the application.
  await expect.element(link).toHaveAttribute("download", "depths.html");
  await expect.element(link).not.toHaveAttribute("target");
});

test("a file on the same page stays in this tab", async () => {
  await render(<ChatMessage message={reply({ type: "file", name: "Gauge log", href: "#gauge" })} />);
  const link = page.getByRole("link", { name: "Gauge log", exact: true });
  await expect.element(link).toHaveAttribute("href", "#gauge");
  await expect.element(link).not.toHaveAttribute("target");
});

test("local raster images are shown and named after the file", async () => {
  await render(
    <ChatMessage
      message={reply(
        { type: "file", name: "tide.png", href: pixel },
        { type: "file", name: "pier.png", mediaType: "image/png", href: blob("image/png") },
      )}
    />,
  );
  for (const name of ["tide.png", "pier.png"]) {
    const image = page.getByRole("img", { name });
    await expect.poll(() => (image.element() as HTMLImageElement).naturalWidth).toBe(1);
  }
  expect(await commands.audit()).toEqual([]);
});

test.for<[string, ChatPart & { type: "file" }]>([
  ["an SVG", { type: "file", name: "File", href: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>" }],
  ["a page", { type: "file", name: "File", mediaType: "image/png", href: "data:text/html,<p>Hello" }],
  ["a script", { type: "file", name: "File", mediaType: "image/png", href: "javascript:alert(1)" }],
  ["a path", { type: "file", name: "File", href: "/files/1" }],
  ["nothing", { type: "file", name: "File" }],
])("a file that leads to %s is only named", async ([, part]) => {
  await render(<ChatMessage message={reply(part)} />);
  await expect.element(page.getByText("File", { exact: true })).toBeVisible();
  expect(document.querySelector(".aq-turn :is(a, img)")).toBeNull();
});

test("a local SVG is offered as a download instead of a picture", async () => {
  const href = blob("image/svg+xml");
  await render(<ChatMessage message={reply({ type: "file", name: "map.svg", mediaType: "image/svg+xml", href })} />);
  await expect.element(page.getByRole("link", { name: "map.svg" })).toHaveAttribute("download", "map.svg");
  expect(document.querySelector("img")).toBeNull();
});

test("an image that no longer exists leaves its name", async () => {
  const href = blob("image/png");
  URL.revokeObjectURL(href);
  await render(<ChatMessage message={reply({ type: "file", name: "pier.png", mediaType: "image/png", href })} />);
  await expect.element(page.getByText("pier.png")).toBeVisible();
  expect(document.querySelector(".aq-turn :is(a, img)")).toBeNull();
});

test("application data shows nothing until renderPart handles it", async () => {
  const chart = { type: "data-chart", id: "1", data: { points: 18 } } as const;
  const message = reply({ type: "text", text: "Depths" }, chart);
  const { rerender } = await render(<ChatMessage message={message} />);
  expect(document.querySelector(".aq-turn")!.childElementCount).toBe(1);
  await rerender(
    <ChatMessage
      message={message}
      renderPart={(part) =>
        part.type === "data-chart" ? `${(part.data as typeof chart.data).points} stations` : undefined
      }
    />,
  );
  await expect.element(page.getByText("18 stations")).toBeVisible();
});

test.for(["ltr", "rtl"] as const)("a long file name wraps inside a narrow chat (%s)", async (direction) => {
  const name = "north-jetty-observations-".repeat(6) + "final.csv";
  const file: ChatPart = { type: "file", name, href: "https://files.example.org/1" };
  await render(
    <div style={{ inlineSize: 288 }}>
      <ChatMessage message={{ id: "ask", author: "user", parts: [file] }} />
      <ChatMessage message={reply(file)} />
    </div>,
    { direction },
  );
  for (const turn of document.querySelectorAll(".aq-turn")) {
    expect(turn.scrollWidth).toBeLessThanOrEqual(turn.clientWidth);
    const [mark, words] = [turn.querySelector(".aq-file > svg")!, turn.querySelector("a")!];
    const [icon, text] = [mark.getBoundingClientRect(), words.getBoundingClientRect()];
    expect(icon.width).toBe(16);
    if (direction === "ltr") expect(icon.right).toBeLessThanOrEqual(text.left);
    else expect(icon.left).toBeGreaterThanOrEqual(text.right);
  }
});
