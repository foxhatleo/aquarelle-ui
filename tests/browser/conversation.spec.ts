import { expect, test } from "@playwright/test";

import { story } from "./story.js";
test("AI conversation", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 680 });
  await story(page, "workflows-ai-conversation--overview");
  const box = page.getByRole("textbox", { name: "Message" });
  await page.getByRole("button", { name: "Summarize July" }).click();
  await expect(page.getByRole("button", { name: "Compare depths" })).toHaveCount(0);
  await box.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await expect(page.getByRole("button", { name: "Stop", exact: true })).toHaveCount(0);
  await box.press("Enter");
  await expect(box).toHaveValue("");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.locator(".aq-tool[data-status=pending]")).toHaveCount(0);
  await expect(box).toHaveValue("");
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeDisabled();
  await page.getByRole("combobox", { name: "Model" }).selectOption("Atlas Mini");
  await page.getByRole("combobox", { name: "Reasoning effort" }).selectOption("Low");
  await page.getByRole("button", { name: "Retry" }).click();
  await box.fill("Next question");
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete");
  await expect(page.locator(".aq-turn footer")).toHaveText("Atlas, High effort");
  await expect(box).toHaveValue("Next question");
  await expect(page.locator(".aq-chat .aq-snippet")).toHaveCount(1);
  // The part names its language, so the code has colors like any other block.
  await expect(page.locator('.aq-chat .aq-snippet [data-syntax="keyword"]')).toHaveText("const");
  await expect.poll(() => page.locator(".aq-transcript").evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.locator(".aq-transcript").evaluate((el) => {
    el.scrollTop = 0;
  });
  await expect(page.getByRole("button", { name: "Jump to latest" })).toBeVisible();
  await box.press("Enter");
  // Sending asks for the new turn, so the reader does not stay behind.
  await expect(page.getByText("Next question")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Jump to latest" })).toHaveCount(0);
  await expect(page.locator(".aq-turn footer")).toHaveText(["Atlas, High effort", "Atlas Mini, Low effort"]);
  await page.locator(".aq-transcript").evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.getByRole("button", { name: "Jump to latest" }).click();
  await expect(page.locator(".aq-transcript")).toBeFocused();
});

test("request controls change the reply without changing previous turns", async ({ page }) => {
  await story(page, "workflows-ai-conversation--overview");
  const box = page.getByRole("textbox", { name: "Message" });
  await box.fill("Compare depths");
  const customize = page.getByRole("button", { name: "Customize response" });
  await customize.press("Enter");
  await page.getByRole("checkbox", { name: "Use Fahrenheit" }).check();
  await page.getByRole("checkbox", { name: "Include source" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(customize).toBeFocused();
  await box.press("Enter");
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete");
  const answer = page.getByRole("article", { name: "Assistant" }).last();
  await expect(answer).toContainText("The estuary warmed by 1.3 °F in July.");
  await expect(answer.locator("strong")).toHaveText("1.3 °F");
  await expect(answer.getByRole("link")).toHaveCount(0);
  const edges = await page.locator(".aq-chat").evaluate((root) => {
    function rect(selector: string) {
      return root.querySelector(selector)?.getBoundingClientRect();
    }
    return [
      rect(".aq-prompt")?.left,
      rect(".aq-turn p")?.left,
      rect(".aq-snippet")?.left,
      rect(".aq-prompt")?.right,
      rect('[data-author="user"]')?.right,
    ];
  });
  expect(edges[0]).toBeDefined();
  expect(edges[1]).toBe(edges[0]);
  expect(edges[2]).toBe(edges[0]);
  expect(edges[4]).toBeCloseTo(edges[3]!, 1);
  await answer.locator("summary").press("Enter");
  await expect(answer.getByText(/Compared the July/)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the model and effort choices follow their value and are as low as the send button in every engine", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await story(page, "workflows-ai-conversation--overview");
  const model = page.getByRole("combobox", { name: "Model" });
  const effort = page.getByRole("combobox", { name: "Reasoning effort" });
  await expect(effort).toHaveValue("High");
  await expect(effort.locator("option:checked")).toHaveText("High effort");
  for (const choice of [model, effort]) {
    await expect(choice).toHaveCSS("appearance", "none");
    expect((await choice.boundingBox())!.height).toBe(28);
    await expect(choice).toHaveCSS("font-size", "14px");
    // The native arrow is gone, so the field draws its own.
    await expect(choice.locator("xpath=..").locator("svg")).toBeVisible();
  }
  // The text and a single row of controls, also in this narrow window.
  expect((await page.locator(".aq-prompt").boundingBox())!.height).toBeLessThanOrEqual(76);
  const width = async () => (await model.boundingBox())!.width;
  const short = await width();
  await model.selectOption("Atlas Mini");
  if (await page.evaluate(() => CSS.supports("field-sizing", "content"))) expect(await width()).toBeGreaterThan(short);
  else expect(await width()).toBe(short);
  await effort.selectOption("Medium");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the field stays empty when a reply that had started stops, and again after its retry", async ({ page }) => {
  await story(page, "components-conversation-chat--playground");
  const box = page.getByRole("textbox", { name: "Message" });
  await box.fill("Wait for details");
  await box.press("Enter");
  await expect(page.getByText("Checking the report…")).toBeVisible();
  await expect(box).toHaveValue("");
  const retry = page.getByRole("button", { name: "Retry" });
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    await expect(retry).toBeVisible();
    await expect(box).toHaveValue("");
    await retry.click();
    await expect(retry).toHaveCount(0);
  }
});

test("stopping leaves a newer draft intact", async ({ page }) => {
  await story(page, "components-conversation-chat--playground");
  const box = page.getByRole("textbox", { name: "Message" });
  await box.fill("Wait for details");
  await box.press("Enter");
  await expect(box).toHaveValue("");
  await box.fill("Another question");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(box).toHaveValue("Another question");
  await expect(page.locator(".aq-outcome")).toHaveText("StoppedRetry");
  await expect(page.getByText("Reply interrupted")).toBeHidden();
  await expect(box).toBeFocused();
});

test("external stop and immediate retry failures keep the partial reply", async ({ page }) => {
  await story(page, "components-conversation-chat--connection-loss");
  const box = page.getByRole("textbox", { name: "Message" });
  const offline = page.getByLabel("Simulate connection loss");
  await box.press("Enter");
  await expect(box).toHaveValue("");
  await offline.check();
  await expect(box).toBeEditable({ timeout: 1500 });
  const retry = page.getByRole("button", { name: "Retry" });
  await retry.click();
  await expect(page.locator(".aq-compose output")).toHaveText("Offline. Reconnect to retry.");
  await retry.click();
  await expect(page.getByRole("article", { name: "Assistant" })).toContainText("Checking the station log…");
  await expect(box).toHaveValue("");
  await offline.uncheck();
  await retry.click();
  await expect(box).toHaveValue("");
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete", { timeout: 8000 });
  await expect(page.getByRole("article", { name: "You" })).toHaveCount(1);
});

test("earlier messages do not render again while a reply streams", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The result does not depend on the browser.");
  await story(page, "workflows-ai-conversation--overview");
  const first = page.locator(".aq-turn").first();
  // React keeps the props of the last render on the element, under a key of its own that starts with this name.
  const props = await first.evaluateHandle((node) => {
    const read = () => Object.entries(node).find(([key]) => key.startsWith("__reactProps$"))?.[1] as unknown;
    return { read, before: undefined as unknown };
  });
  await page.getByRole("textbox", { name: "Message" }).fill("Summarize July");
  await page.keyboard.press("Enter");
  await expect(page.locator(".aq-tool")).toHaveText(/^Checking samples/);
  expect(await props.evaluate((state) => typeof (state.before = state.read()))).toBe("object");
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete");
  expect(await props.evaluate((state) => state.before === state.read())).toBe(true);
});

test("opening a cited source keeps the conversation and the draft", async ({ page, context }) => {
  await context.route("https://www.usgs.gov/**", (route) => route.fulfill({ body: "Source" }));
  await story(page, "workflows-ai-conversation--overview");
  const box = page.getByRole("textbox", { name: "Message" });
  await box.fill("Summarize July");
  await box.press("Enter");
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete");
  await box.fill("What about June?");
  const opened = page.waitForEvent("popup");
  await page.getByRole("link", { name: "About water temperature (USGS)" }).click();
  await expect((await opened).getByText("Source")).toBeVisible();
  await expect(box).toHaveValue("What about June?");
  await expect(page.getByRole("article")).toHaveCount(3);
});

test("a slow model shows that a reply is on its way", async ({ page }) => {
  await story(page, "components-conversation-chat--first-token");
  const pending = page.locator(".aq-pending");
  await expect(pending).toHaveText("Waiting for a reply…");
  await expect(pending).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("article")).toHaveCount(1);
  const animation = () => pending.evaluate((row) => getComputedStyle(row, "::before").animationName);
  expect(await animation()).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await animation()).not.toBe("none");
  await expect(page.getByText("South Pier is 12 cm deeper")).toBeVisible();
  await expect(pending).toHaveCount(0);
});

test("Retry and Send stay on a phone screen after a second reply is stopped", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await story(page, "workflows-ai-conversation--overview");
  const box = page.getByRole("textbox", { name: "Message" });
  await box.fill("Compare depths");
  await box.press("Enter");
  await expect(page.locator(".aq-compose output")).toHaveText("Reply complete");
  await box.fill("Summarize July");
  await box.press("Enter");
  await expect(page.getByRole("article").last()).toContainText("The estuary warmed");
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Retry/ })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".aq-turn footer")).toHaveText(["Atlas, High effort", "Atlas, High effort"]);
});

test("a full page chat uses the whole window and keeps Stop in place", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await story(page, "components-conversation-chat--full-page");
  const chat = page.locator(".aq-chat");
  for (const height of [900, 1200, 1440, 500]) {
    await page.setViewportSize({ width: 1280, height });
    const [outer, composer, transcript] = await chat.evaluate((node) =>
      [node.parentElement!, node.querySelector(".aq-compose")!, node.querySelector(".aq-transcript")!].map((part) => {
        const { top, bottom } = part.getBoundingClientRect();
        return { top, bottom };
      }),
    );
    expect(outer!.bottom).toBeGreaterThan(height - 60);
    expect(outer!.bottom).toBeLessThanOrEqual(height);
    expect(composer!.bottom).toBeCloseTo(outer!.bottom, 0);
    expect(transcript!.top).toBeCloseTo(outer!.top, 0);
    expect(composer!.top - transcript!.bottom).toBeCloseTo(24, 0);
  }
  const place = (name: string) =>
    page.getByRole("button", { name, exact: true }).evaluate((node) => node.getBoundingClientRect().top);
  const send = await place("Send");
  await page.getByRole("textbox", { name: "Message" }).fill("Wait for details");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Checking the report…")).toBeVisible();
  expect(await place("Stop")).toBe(send);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
});

for (const layout of ["playground", "full-page"])
  test(`a printed conversation is complete (${layout})`, async ({ page, browserName }) => {
    await story(page, "components-conversation-chat--" + layout);
    const box = page.getByRole("textbox", { name: "Message" });
    const transcript = page.locator(".aq-transcript");
    for (let i = 1; i <= 5; i++) {
      await box.fill(`Question ${i}. ` + "Compare the stations along the whole shore. ".repeat(20));
      await box.press("Enter");
      await expect(page.getByRole("article")).toHaveCount(1 + 2 * i);
    }
    await box.fill("Wait for details");
    await box.press("Enter");
    await expect(page.getByText("Checking the report…")).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".aq-pending")).toBeHidden();
    await page.emulateMedia({ media: "screen" });
    await page.getByRole("button", { name: "Stop", exact: true }).click();
    await transcript.evaluate((node) => {
      node.scrollTop = 200;
    });
    await expect(page.getByRole("button", { name: "Jump to latest" })).toBeVisible();

    await page.emulateMedia({ media: "print" });
    const size = await transcript.evaluate((node) => ({
      visible: node.getBoundingClientRect().height,
      content: node.firstElementChild!.getBoundingClientRect().height,
      clips: getComputedStyle(node).overflowY,
    }));
    expect(size.clips).toBe("visible");
    expect(size.visible).toBeGreaterThanOrEqual(size.content);
    const first = await page.getByRole("article").first().boundingBox();
    expect(first!.y).toBeGreaterThanOrEqual(0);
    expect(first!.height).toBeGreaterThan(20);
    await expect(box).toBeHidden();
    await expect(page.getByRole("button")).toHaveCount(0);
    // The record says that the last reply broke off.
    await expect(page.locator(".aq-outcome")).toHaveText(/^Stopped/);
    if (browserName === "chromium") {
      const pages = (await page.pdf()).toString("latin1").match(/\/Type \/Page\b/g);
      expect(pages!.length).toBeGreaterThan(1);
    }
    await page.emulateMedia({ media: "screen" });
    await expect.poll(() => transcript.evaluate((node) => Math.round(node.scrollTop))).toBe(200);
  });

test("Enter on a phone adds a line and the button sends", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates a phone here.");
  const phone = await browser.newContext({
    baseURL: baseURL!,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 700 },
  });
  const page = await phone.newPage();
  await story(page, "components-conversation-chat--playground");
  const box = page.getByRole("textbox", { name: "Message" });
  await expect(box).toHaveAttribute("enterkeyhint", "enter");
  await box.tap();
  await page.keyboard.type("Compare stations");
  await page.keyboard.press("Enter");
  await page.keyboard.type("in July");
  await expect(box).toHaveValue("Compare stations\nin July");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button", { name: "Send", exact: true }).tap();
  await expect(page.getByRole("article")).toHaveCount(3);
  await phone.close();
});

test("a touch screen shows the actions of earlier replies apart from the next question", async ({
  browser,
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates a phone here.");
  const phone = await browser.newContext({
    baseURL: baseURL!,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 700 },
  });
  const page = await phone.newPage();
  await story(page, "components-conversation-chat--regenerate");
  await page.getByRole("textbox", { name: "Message" }).fill("Which one is next?");
  await page.getByRole("button", { name: "Send", exact: true }).tap();
  const actions = page.locator(".aq-reply-actions");
  await expect(actions).toHaveCount(2);
  await expect(actions.first()).toHaveCSS("opacity", "1");
  const [row, question] = [
    await actions.first().boundingBox(),
    await page.getByText("Which one is next?").boundingBox(),
  ];
  expect(question!.y - row!.y - row!.height).toBeGreaterThan(16);
  await phone.close();
});

test("the field of an edited question is whole on a phone", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates a phone here.");
  const phone = await browser.newContext({
    baseURL: baseURL!,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 760 },
  });
  const page = await phone.newPage();
  await story(page, "components-conversation-chat--edit");
  const region = page.getByRole("region", { name: "Conversation" });
  await page.getByRole("button", { name: "Edit question" }).first().tap();
  await expect(page.getByRole("textbox", { name: "Edit question" })).toBeFocused();
  const top = async (part: string) => (await page.locator(part).boundingBox())!.y;
  await expect.poll(async () => (await top(".aq-edit")) - (await region.boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await phone.close();
});

test("the controls of the example fit one row on the narrowest phone", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates a phone here.");
  const phone = await browser.newContext({
    baseURL: baseURL!,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 640 },
  });
  const page = await phone.newPage();
  await story(page, "workflows-ai-conversation--overview");
  // A line of text and a row of controls, each 44px high for a finger.
  expect((await page.locator(".aq-prompt").boundingBox())!.height).toBeLessThanOrEqual(92);
  const boxes = await page
    .locator(".aq-composer-actions :is(button, select)")
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
  expect(boxes).toHaveLength(5);
  // The areas for taps touch, and none covers a part of the next one.
  for (const [i, box] of boxes.slice(1).entries()) expect(box.left).toBeGreaterThanOrEqual(boxes[i]!.right - 0.1);
  await phone.close();
});

test("a composer without controls is one row high and holds long text in a narrow window", async ({ page }) => {
  await story(page, "components-conversation-composer--playground");
  const box = page.getByRole("textbox", { name: "Message" });
  const prompt = page.locator(".aq-prompt");
  expect(await prompt.evaluate((node) => node.getBoundingClientRect().height)).toBe(44);
  await page.setViewportSize({ width: 320, height: 720 });
  await box.fill("Compare the stations along the whole shore. ".repeat(4));
  const [text, button] = [await box.boundingBox(), await page.getByRole("button", { name: "Send" }).boundingBox()];
  expect(text!.height).toBeGreaterThan(70);
  expect(button!.x).toBeGreaterThanOrEqual(text!.x + text!.width);
  const outer = (await prompt.boundingBox())!;
  expect(outer.y + outer.height - button!.y - button!.height).toBeCloseTo(8, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the example takes a file, asks before a change and edits a question, by keyboard and without a request", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.clock.install();
  await story(page, "workflows-ai-conversation--overview");
  const outside: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(baseURL!) && !/^(blob|data):/.test(request.url())) outside.push(request.url());
  });
  const box = page.getByRole("textbox", { name: "Message" });
  const status = page.locator(".aq-compose output");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const row = (state: string) => page.getByRole("group", { name: "Exclude 2 stations " + state });
  const chooser = page.waitForEvent("filechooser");
  await button("Attach files").press("Enter");
  await (await chooser).setFiles({ name: "tide-log.csv", mimeType: "text/csv", buffer: Buffer.from("depth\n12\n") });
  await expect(page.getByRole("list", { name: "Attached files" })).toHaveText("tide-log.csv");
  await box.fill("Exclude the shallows");
  await box.press("Enter");
  await expect(status).toHaveText("Waiting for your approval");
  await expect(page.getByRole("article", { name: "You" }).getByRole("link", { name: "tide-log.csv" })).toBeVisible();

  // The sample completes after 600 ms. Let Stop win regardless of the test runner's speed.
  await page.clock.pauseAt(Date.now() + 60_000);
  await button("Approve Exclude 2 stations").press("Enter");
  await expect(row("In progress")).toBeFocused();
  await button("Stop").press("Enter");
  // The original operation can finish in the background without changing the stopped row.
  await page.clock.runFor(700);
  await page.clock.resume();
  await expect(row("Stopped")).toBeVisible();
  await button("Retry").press("Enter");
  // The tool never reported back, so the reader is asked about the same change again.
  await button("Approve Exclude 2 stations").press("Enter");
  await expect(row("Completed")).toBeVisible();
  await expect(status).toHaveText("Reply complete");

  await box.fill("Summarize July");
  await box.press("Enter");
  await expect(page.getByRole("article").last()).toContainText("The deeper stations warmed by 0.5 °C in July.");
  await expect(status).toHaveText("Reply complete");
  await button("Edit question").first().press("Enter");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Compare depths");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("article").last()).toContainText("The estuary warmed by 0.7 °C in July.");
  await expect(page.getByRole("article", { name: "You" }).getByRole("link", { name: "tide-log.csv" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  expect(outside).toEqual([]);
});
