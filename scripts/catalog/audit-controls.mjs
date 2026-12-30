import { expect } from "@playwright/test";

/**
 * Give every control of every Playground its empty value, and expect the example to keep rendering. Compare its text with
 * the code beside it too.
 */
export async function auditControls(browser, url, ids) {
  const failures = [];
  let edits = 0;
  const queue = [...ids];
  async function run() {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    while (queue.length) {
      const id = queue.shift();
      await page.goto(url + "/iframe.html?viewMode=story&externalAudit=1&id=" + id);
      await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id);
      const result = await page.evaluate(editEach, id);
      edits += result.edits;
      failures.push(...result.failures.map((failure) => id + " " + failure));
    }
    await page.close();
  }
  await Promise.all(Array.from({ length: 4 }, run));
  expect(failures).toEqual([]);
  return edits;
}

// Runs in the preview, which reports each edit once the example has rendered.
async function editEach(storyId) {
  const { __STORYBOOK_ADDONS_CHANNEL__: channel, __STORYBOOK_PREVIEW__: preview } = window;
  const { argTypes, initialArgs, parameters } = await preview.storyStoreValue.loadStory({ storyId });
  // What the button of an editor without a value inserts.
  const empty = { boolean: false, number: 0, text: "", object: {} };
  const failures = [];
  // The Code tab sits below the example. The first of these that the example sets is its most visible text.
  const names = ["label", "title", "legend", "caption", "thumbLabel", "aria-label", "showLabel", "children"];
  const text = names.map((name) => initialArgs[name]).find((value) => typeof value === "string");
  if (text && !parameters.docs.source.code.includes(text)) failures.push(JSON.stringify(text) + " is not in its code");
  const lists = new Set();
  let edits = 0;
  let error;
  channel.on("storyThrewException", ({ message }) => (error = message));
  async function send(event, data, reply) {
    const { promise, resolve, reject } = Promise.withResolvers();
    const timer = setTimeout(reject, 5000, Error(storyId + " did not answer " + event));
    channel.once(reply, resolve);
    channel.emit(event, { storyId, ...data });
    await promise;
    clearTimeout(timer);
  }
  for (const [name, { control, options, table, type, if: condition }] of Object.entries(argTypes)) {
    if (!control?.type || control.disable || table?.disable) continue;
    // Some editors appear once another argument is set or gone.
    if (condition && !(condition.exists === false && !(condition.arg in initialArgs))) continue;
    // The channel of the development server sends a list once, so a second control with the same one stays empty.
    if (options && lists.has(options)) failures.push(name + " shares its options with another control");
    lists.add(options);
    const initial = initialArgs[name];
    // An object in the example can be edited, but not replaced with an empty one.
    if (control.type === "object" && initial && !Array.isArray(initial)) continue;
    const value = options ? options[0] : type?.name === "array" ? [] : empty[control.type];
    edits++;
    await send("updateStoryArgs", { updatedArgs: { [name]: value } }, "storyArgsUpdated");
    if (error) {
      failures.push(name + " " + JSON.stringify(value) + ": " + error);
      await send("resetStoryArgs", {}, "storyArgsUpdated");
      await send("forceRemount", {}, "storyRendered");
      error = undefined;
    } else await send("resetStoryArgs", {}, "storyArgsUpdated");
  }
  return { edits, failures };
}
