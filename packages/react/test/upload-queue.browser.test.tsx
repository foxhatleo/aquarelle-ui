import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { UploadQueue, type Upload } from "../src/forms/index.js";
import { render } from "./render.js";

const picker = () => page.getByLabelText("Add files");
const status = () => page.getByRole("status");
const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const file = (name: string, content = "a") => new File([content], name);

/** Transfers that wait until the test ends them. */
function transfers() {
  const list = new Map<string, { finish: () => void; fail: (error: unknown) => void }>();
  const upload: Upload = ({ name }) =>
    new Promise((finish, fail) => {
      list.set(name, { finish, fail });
    });
  const started = (name: string) => expect.poll(() => list.has(name)).toBe(true);
  return { list, upload, started };
}
/** Every text the queue gives to a screen reader, in order. */
function listen() {
  const heard: string[] = [];
  const observer = new MutationObserver((changes) => {
    const regions = new Set(changes.map(({ target }) => (target as HTMLElement).closest("output")));
    for (const region of regions) if (region?.innerText) heard.push(region.innerText);
  });
  observer.observe(document.body, { subtree: true, childList: true });
  return { heard, stop: () => observer.disconnect() };
}

let log = vi.spyOn(console, "error");
beforeEach(() => {
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
});

test("one status region waits for the first file and then names each file with its result", async () => {
  const { list, upload, started } = transfers();
  await render(
    <UploadQueue label="Photos" upload={upload} validate={({ size }) => (size ? undefined : "This file is empty.")} />,
  );
  expect(status().elements()).toHaveLength(1);
  await expect.element(status()).toBeEmptyDOMElement();
  await userEvent.upload(picker(), [file("depth.csv"), file("empty.csv", "")]);
  await expect.element(status()).toHaveTextContent("empty.csv: This file is empty.");
  await expect.element(row("empty.csv")).toMatchTextContent(/This file is empty\./);
  await started("depth.csv");
  list.get("depth.csv")!.finish();
  await expect.element(status()).toHaveTextContent("depth.csv: Complete");
  expect(status().elements()).toHaveLength(1);
});

test("the application explains a failure and says whether trying again can help", async () => {
  const { list, upload, started } = transfers();
  await render(
    <UploadQueue
      label="Photos"
      upload={upload}
      describeError={(error, { name }) =>
        error === 413 ? { message: `${name} is over 10 MB.`, retryable: false } : error === 503 ? "Busy." : undefined
      }
    />,
  );
  const { heard, stop } = listen();
  await userEvent.upload(picker(), [file("large.jpg"), file("busy.jpg"), file("other.jpg")]);
  for (const [name, code] of [
    ["large.jpg", 413],
    ["busy.jpg", 503],
    ["other.jpg", 500],
  ] as const) {
    await started(name);
    list.get(name)!.fail(code);
  }
  await expect.element(row("large.jpg")).toMatchTextContent(/is over 10 MB\./);
  await expect.element(row("busy.jpg")).toMatchTextContent(/Busy\./);
  await expect.element(row("other.jpg")).toMatchTextContent(/Upload failed/);
  await expect
    .poll(() => heard.join("\n").split("\n"))
    .toEqual(["large.jpg: large.jpg is over 10 MB.", "busy.jpg: Busy.", "other.jpg: Upload failed"]);
  stop();
  await expect.element(button("Retry busy.jpg")).toBeVisible();
  await expect.element(button("Retry other.jpg")).toBeVisible();
  await expect.element(button("Retry large.jpg")).not.toBeInTheDocument();
  await expect.element(button("Remove large.jpg")).toBeVisible();
  expect(log).not.toHaveBeenCalled();
});

test("a failure without an explanation reaches the console once and never the page", async () => {
  const { list, upload, started } = transfers();
  await render(<UploadQueue label="Photos" upload={upload} />);
  await userEvent.upload(picker(), file("a.jpg"));
  await started("a.jpg");
  const error = Error("ECONNRESET 10.0.0.4");
  list.get("a.jpg")!.fail(error);
  await expect.element(row("a.jpg")).toMatchTextContent(/Upload failed/);
  await expect.element(status()).toHaveTextContent("a.jpg: Upload failed");
  expect(document.body.textContent).not.toContain("ECONNRESET");
  expect(log.mock.calls.filter((call) => call.includes(error))).toHaveLength(1);
});

test("a large batch is announced by its failures and one summary", async () => {
  const { list, upload, started } = transfers();
  await render(<UploadQueue label="Photos" upload={upload} />);
  const { heard, stop } = listen();
  const names = Array.from({ length: 10 }, (_, i) => `photo-${i}.jpg`);
  await userEvent.upload(
    picker(),
    names.map((name) => file(name)),
  );
  for (const name of names) {
    await started(name);
    if (name === "photo-4.jpg") list.get(name)!.fail("offline");
    else list.get(name)!.finish();
    await expect.element(button("Cancel " + name)).not.toBeInTheDocument();
    // Later results do not take a failure away from someone who reads the page.
    if (name === "photo-6.jpg") await expect.element(status()).toHaveTextContent("photo-4.jpg: Upload failed");
  }
  await expect.element(status()).toHaveTextContent("10 files: 9 complete, 1 not uploaded");
  stop();
  expect(heard).toEqual(["photo-4.jpg: Upload failed", "10 files: 9 complete, 1 not uploaded"]);
});

test("the same failure is announced again after a retry", async () => {
  const { list, upload, started } = transfers();
  await render(<UploadQueue label="Photos" upload={upload} />);
  const { heard, stop } = listen();
  await userEvent.upload(picker(), file("a.jpg"));
  await started("a.jpg");
  list.get("a.jpg")!.fail("offline");
  list.delete("a.jpg");
  await userEvent.click(button("Retry a.jpg"));
  // An outdated result would mislead someone who reads the page while the file is on its way.
  await expect.element(status()).toBeEmptyDOMElement();
  await started("a.jpg");
  list.get("a.jpg")!.fail("offline");
  await expect.element(button("Retry a.jpg")).toBeVisible();
  await userEvent.click(button("Remove a.jpg"));
  await expect.element(status()).toBeEmptyDOMElement();
  stop();
  expect(heard).toEqual(["a.jpg: Upload failed", "a.jpg: Upload failed"]);
});

test("translated labels put the file name and the counts where the language needs them", async () => {
  await render(
    <UploadQueue
      label="Fotos"
      validate={() => "Leer"}
      upload={async () => {}}
      labels={{ fileStatus: (name, text) => `${text} (${name})`, filesChanged: (count) => `${count} Dateien geprüft` }}
    />,
  );
  await userEvent.upload(picker(), file("a.jpg"));
  await expect.element(status()).toHaveTextContent("Leer (a.jpg)");
  await userEvent.upload(
    picker(),
    ["b", "c", "d", "e"].map((name) => file(name)),
  );
  await expect.element(status()).toHaveTextContent("4 Dateien geprüft");
});

test("a double click on Remove deletes one file", async () => {
  await render(<UploadQueue label="Photos" upload={async () => {}} />);
  await userEvent.upload(
    picker(),
    ["a", "b", "c", "d"].map((name) => file(name + ".jpg")),
  );
  await expect.element(row("a.jpg")).toMatchTextContent(/Complete/);
  await userEvent.dblClick(button("Remove b.jpg"));
  await expect.element(row("b.jpg")).not.toBeInTheDocument();
  expect(page.getByRole("listitem").elements()).toHaveLength(3);
});

test("files beyond the limit wait with a Cancel button and start when a place is free", async () => {
  const { list, upload, started } = transfers();
  await render(<UploadQueue label="Photos" upload={upload} />);
  const { heard, stop } = listen();
  const names = ["a.jpg", "b.jpg", "c.jpg", "d.jpg", "e.jpg"];
  await userEvent.upload(
    picker(),
    names.map((name) => file(name)),
  );
  await expect.element(row("d.jpg")).toMatchTextContent(/Waiting/);
  expect(page.getByRole("progressbar").elements()).toHaveLength(3);
  expect(list.has("d.jpg")).toBe(false);
  await expect.element(button("Remove d.jpg")).not.toBeInTheDocument();
  await userEvent.click(button("Cancel e.jpg"));
  await expect.element(row("e.jpg")).toMatchTextContent(/Cancelled/);

  // The button keeps its focus while the file goes from waiting to uploading.
  (button("Cancel d.jpg").element() as HTMLElement).focus();
  list.get("a.jpg")!.finish();
  await started("d.jpg");
  await expect.element(row("d.jpg")).toMatchTextContent(/Uploading/);
  await expect.element(button("Cancel d.jpg")).toHaveFocus();
  for (const name of ["b.jpg", "c.jpg", "d.jpg"]) list.get(name)!.finish();
  await expect.element(row("d.jpg")).toMatchTextContent(/Complete/);
  await expect.element(picker()).toHaveFocus();
  expect(list.has("e.jpg")).toBe(false);
  await expect.element(status()).toHaveTextContent("5 files: 4 complete, 1 not uploaded");
  stop();
  expect(heard).toEqual(["e.jpg: Cancelled", "5 files: 4 complete, 1 not uploaded"]);
});

test("the application chooses how many files transfer at once", async () => {
  const { list, upload } = transfers();
  const queue = (concurrency: number) => <UploadQueue label="Photos" upload={upload} concurrency={concurrency} />;
  const { rerender } = await render(queue(1));
  await userEvent.upload(
    picker(),
    ["a", "b", "c", "d", "e"].map((name) => file(name)),
  );
  await expect.poll(() => list.size).toBe(1);
  await rerender(queue(Number.POSITIVE_INFINITY));
  expect(list.size).toBe(5);
});
