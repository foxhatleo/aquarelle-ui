import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";

const open = (page: Page) => story(page, "workflows-formatted-replies--overview");
const last = (page: Page) => page.getByRole("article", { name: "Assistant" }).last();
/** The example answers with the Markdown of the question. */
async function send(page: Page, markdown: string) {
  const box = page.getByRole("textbox", { name: "Message" });
  await box.fill(markdown);
  await box.press("Enter");
}
async function answer(page: Page, markdown: string) {
  await send(page, markdown);
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete", { timeout: 15000 });
}

test("a reply shows its Markdown as headings, lists, links and a table", async ({ page }) => {
  await open(page);
  const reply = last(page);
  await expect(reply.getByRole("heading", { level: 2 })).toHaveText("July at three stations");
  await expect(reply.getByRole("heading", { level: 3 })).toHaveText("Before you publish");
  await expect(reply.getByRole("listitem")).toHaveCount(3);
  await expect(reply.getByRole("columnheader")).toHaveText([
    "Station",
    "Depth (cm)",
    "June (°C)",
    "July (°C)",
    "Change (°C)",
  ]);
  await expect(reply.getByRole("row")).toHaveCount(4);
  const link = reply.getByRole("link", { name: "depth affects temperature Opens in a new tab" });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(reply).not.toContainText(/##|\*\*|`|---|\]\(/);
});

test("a formatted reply has the size and measure of chat text", async ({ page }) => {
  await open(page);
  const reply = last(page);
  const paragraph = reply.locator("p").first();
  await expect(paragraph).toHaveCSS("font-size", "16px");
  await expect(paragraph).toHaveCSS("line-height", "25.6px");
  await expect(reply.getByRole("heading", { level: 2 })).toHaveCSS("font-size", "18px");
  await expect(reply.getByRole("heading", { level: 2 })).toHaveCSS("margin-top", "0px");
  await expect(reply.getByRole("heading", { level: 3 })).toHaveCSS("margin-top", "24px");
  const width = (part: string) => reply.locator(part).evaluate((node) => node.getBoundingClientRect().width);
  expect(await width("ol")).toBeCloseTo(608, 0);
  expect(await width("table")).toBeCloseTo(await reply.evaluate((node) => node.getBoundingClientRect().width), 0);
});

test("a quotation in a reply does not outrank its headings", async ({ page }) => {
  await open(page);
  await answer(page, "Plan the next visit");
  await expect(last(page).locator("blockquote p")).toHaveCSS("font-size", "16px");
});

test("a wide table scrolls by keyboard on a phone and the page does not", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await open(page);
  const table = page.getByRole("region", { name: "Station, Depth (cm), June (°C), July (°C), Change (°C)" });
  await expect(table).toHaveAttribute("tabindex", "0");
  expect(await table.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(20);
  await answer(page, "```ts\nconst stations = await readStations('a-long-name-for-a-file-of-stations.json');\n```");
  await expect(last(page).locator("pre")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a reply cannot run a script, load an image or open another kind of address", async ({ page, baseURL }) => {
  await open(page);
  const outside: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(baseURL!) && !/^(blob|data):/.test(request.url())) outside.push(request.url());
  });
  await answer(
    page,
    [
      "<img src=x onerror=alert(1)> and <script>alert(1)</script>",
      "[Script](javascript:alert(1)), [encoded](java&#x73;cript:alert(1)), [data](data:text/html,hi)",
      "[Sign out](/logout) and [other host](//example.com/a)",
      "![Tide chart](https://example.com/tide.png?reader=1)",
      "[![Gauge photo](https://example.com/gauge.png)](https://example.com/gauge)",
      "[Notes](#notes) and https://example.com/log",
      "![](https://example.com/pixel.gif)",
    ].join("\n\n"),
  );
  const reply = last(page);
  await expect(reply).toContainText("<img src=x onerror=alert(1)> and <script>alert(1)</script>");
  await expect(reply.locator("img, script, iframe, [onerror]")).toHaveCount(0);
  const links = await reply.getByRole("link").evaluateAll((all) => all.map((node) => node.getAttribute("href")));
  expect(links).toEqual([
    "https://example.com/tide.png?reader=1",
    "https://example.com/gauge",
    "#notes",
    "https://example.com/log",
    "https://example.com/pixel.gif",
  ]);
  for (const words of ["Script", "encoded", "data", "Sign out", "other host"]) await expect(reply).toContainText(words);
  await expect(reply.getByRole("link", { name: "Gauge photo" })).toHaveCount(1);
  await expect(reply.getByRole("link", { name: "Image" })).toHaveCount(1);
  expect(outside).toEqual([]);
});

const mixed = `Stations:
* **Heron Point**: use \`depth\` and *not* the old name
* [Gauge log](https://example.com/log) of [![photo](https://example.com/a.png)](https://example.com/b)

1. First, a ***strong*** word
2. Then 5 * 3 = 15 and snake_case, ~~not this~~

| **Name** | Value |
|---|---|
| Mill Creek | \`6\` |

~~~
| not | a table
**not bold**
~~~

- [ ] Check
---
End of **the** report`;

for (const [name, question] of [
  ["a checklist", "Plan the next visit"],
  ["a code block", "Show the filter"],
  // Every shift cuts the fragments of three characters in another place.
  ["mixed marks", mixed],
  ["mixed marks, shifted by one", "A" + mixed],
  ["mixed marks, shifted by two", "AB" + mixed],
] as const)
  test(`a streaming reply never shows raw marks or replaces what is there: ${name}`, async ({ page }) => {
    await open(page);
    await page.locator(".aq-transcript").evaluate((root) => {
      const seen = { removed: [] as string[], raw: [] as string[], steps: 0 };
      Object.assign(window, { seen });
      new MutationObserver((records) => {
        const reply = [...root.querySelectorAll('[data-author="assistant"]')].at(-1)!;
        for (const { target, removedNodes } of records)
          // The pieces of a line of code follow its colors, which its component tests cover.
          for (const node of (target as Element).closest?.(".aq-line") ? [] : removedNodes)
            if (node instanceof HTMLElement && reply.contains(target)) seen.removed.push(node.outerHTML.slice(0, 90));
        const copy = reply.cloneNode(true) as HTMLElement;
        for (const code of copy.querySelectorAll("pre")) code.remove();
        seen.steps += 1;
        const raw = /.{0,12}(\*\*|`|#|~~|\||--|\]\(|\[).{0,12}/.exec(copy.textContent);
        if (raw) seen.raw.push(raw[0]);
      }).observe(root, { childList: true, subtree: true, characterData: true });
    });
    await answer(page, question);
    const seen = await page.evaluate(
      () => (window as unknown as { seen: { removed: string[]; raw: string[]; steps: number } }).seen,
    );
    expect(seen.steps).toBeGreaterThan(10);
    expect(seen.raw).toEqual([]);
    expect(seen.removed).toEqual([]);
  });

test("a marked reply arrives whole, with its numbers and its literal marks", async ({ page }) => {
  await open(page);
  await answer(page, mixed);
  const reply = last(page);
  await expect(reply.locator("strong")).toHaveText(["Heron Point", "strong", "Name", "the"]);
  await expect(reply.locator("em")).toHaveText(["not", "strong"]);
  await expect(reply).toContainText("Then 5 * 3 = 15 and snake_case, not this");
  await expect(reply.locator("pre")).toHaveText("| not | a table\n**not bold**");
  await expect(reply.getByRole("checkbox", { name: "To do" })).toBeDisabled();
  await expect(reply.locator("hr")).toHaveCount(1);
  await answer(page, "Use the pattern *.ts and call _private or **");
  await expect(last(page)).toContainText("Use the pattern *.ts and call _private or **");
});

test("code is a code block before its fence closes", async ({ page }) => {
  await open(page);
  // The question itself has no end to its fence.
  await answer(page, "```ts\nconst deep = 1;");
  await expect(last(page).locator("pre")).toHaveText("const deep = 1;");
  await expect(last(page).getByRole("button", { name: "Copy code ts" })).toBeVisible();
});

test("finished replies do not render again while a reply streams", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The result does not depend on the browser.");
  await open(page);
  // React keeps the props of the last render on the element, under a key of its own that starts with this name.
  const state = await last(page).evaluateHandle((article) => {
    const read = () =>
      [article, ...article.querySelectorAll("*")].map(
        (node) => Object.entries(node).find(([key]) => key.startsWith("__reactProps$"))?.[1] as unknown,
      );
    return { read, before: read() };
  });
  expect(await state.evaluate(({ before }) => before.length)).toBeGreaterThan(20);
  await answer(page, "Show the filter");
  expect(
    await state.evaluate(({ read, before }) => {
      const after = read();
      return after.length === before.length && after.every((props, i) => props && props === before[i]);
    }),
  ).toBe(true);
});

test("each part of a reply takes the direction of its language", async ({ page }) => {
  await open(page);
  await answer(page, "The report says:\n\n## תחנות\n\nהמים התחממו ביולי.\n\n- תחנה אחת\n- North Jetty");
  const reply = last(page);
  const edge = (part: string, side: "left" | "right") =>
    reply.locator(part).evaluate((node, which) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return Math.abs(range.getBoundingClientRect()[which] - node.getBoundingClientRect()[which]);
    }, side);
  expect(await edge("p >> nth=0", "left")).toBeLessThan(2);
  expect(await edge("p >> nth=1", "right")).toBeLessThan(2);
  expect(await edge("h2", "right")).toBeLessThan(2);
  await expect(reply.locator("ul")).toHaveCSS("direction", "rtl");
});

test("footnotes of two replies do not share an ID", async ({ page }) => {
  await open(page);
  for (let i = 0; i < 2; i++) await answer(page, "South Pier is deepest.[^1]\n\n[^1]: Measured in July.");
  const ids = await page.locator(".aq-chat [id]").evaluateAll((all) => all.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
  const note = last(page).getByRole("link", { name: "1", exact: true });
  const target = await note.getAttribute("href");
  await expect(last(page).locator(`[id="${target!.slice(1)}"]`)).toContainText("Measured in July.");
});
