import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Chat, Composer, type ChatAttachment, type ChatStream, type Message } from "../src/chat/index.js";
import { FileInput } from "../src/index.js";
import { circledLabels } from "./circled.js";
import { carry, drag, drop } from "./drag.js";
import { render } from "./render.js";

const quiet = () => {};
const field = page.getByRole("textbox", { name: "Message" });
const send = page.getByRole("button", { name: "Send" });
const files = page.getByRole("list", { name: "Attached files" });
const status = page.getByRole("status");
const transcript = () => document.querySelector<HTMLElement>(".aq-transcript")!;
const box = () => document.querySelector<HTMLElement>(".aq-compose .aq-prompt")!;
const file = (name: string, type = "text/csv") => new File(["1"], name, { type });
const march = file("march.csv");
const report = file("report.pdf", "application/pdf");
const host = { status: "idle", onSend: () => true, onStop: quiet, onRetry: quiet } as const;
const attached = () => vi.fn<(files: File[]) => void>();
const names = (spy: ReturnType<typeof attached>) => spy.mock.calls.map(([given]) => given.map(({ name }) => name));
const history: Message[] = [
  { id: "q", author: "user", parts: [{ type: "text", text: "Which station?" }] },
  { id: "a", author: "assistant", parts: [{ type: "text", text: "South Pier." }] },
];
/** Waits until the reader stops it. */
const endless: ChatStream = async function* ({ signal }) {
  yield "Comparing";
  await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
};

/** An application that lists the files at once, as one with quick uploads does. */
function Owner({ stream = endless, accept }: { stream?: ChatStream; accept?: string }) {
  const [own, setOwn] = useState<readonly ChatAttachment[]>([]);
  const add = (picked: File[]) =>
    setOwn((before) => [...before, ...picked.map(({ name }) => ({ type: "file" as const, id: name, name }))]);
  return (
    <Chat
      stream={stream}
      defaultMessages={history}
      attachments={own}
      onAttachmentsChange={setOwn}
      onAttach={add}
      accept={accept}
    />
  );
}

test("files dropped anywhere on a chat go to the composer, which takes focus and reads them out", async () => {
  await render(<Owner />);
  // The region has to be there before the first file, or screen readers miss it.
  const region = box().querySelector("[aria-live=polite]")!;
  expect(region).toBeEmptyDOMElement();
  expect(await drop(transcript(), march, report)).toBe(true);
  await expect.element(files.getByRole("listitem")).toHaveLength(2);
  expect(region).toContainElement(files.element() as HTMLElement);
  await expect.element(field).toHaveFocus();
  await drop(box(), file("april.csv"));
  await expect.element(files.getByRole("listitem")).toHaveLength(3);
  expect(await commands.audit()).toEqual([]);
});

test("the composer names files that do not match, until the next change", async () => {
  await render(<Owner accept="text/csv,.log" />);
  await drop(box(), report, march, file("pier.png", "image/png"));
  await expect.element(files.getByRole("listitem")).toHaveLength(1);
  await expect.element(status).toHaveTextContent("File type not accepted: report.pdf, pier.png");
  expect(getComputedStyle(status.element()).position).toBe("static");
  await userEvent.fill(field, "Compare");
  await expect.element(status).not.toMatchTextContent(/report\.pdf/);
  await drop(box(), report);
  await expect.element(status).toMatchTextContent(/report\.pdf/);
  await drop(box(), file("tide.log", ""));
  await expect.element(status).not.toMatchTextContent(/report\.pdf/);
  // Sending is a change as well, and so is the reply.
  await drop(box(), report);
  await userEvent.click(send);
  await expect.element(status).toHaveTextContent("Reply in progress");
});

test("the names of refused files stand beside the button after a failure too", async () => {
  await render(
    <Chat
      stream={() => {
        throw new Error("offline");
      }}
      onError={quiet}
      onAttach={quiet}
      accept=".csv"
      defaultDraft="Compare"
    />,
  );
  await userEvent.click(send);
  await expect.element(page.getByRole("button", { name: "Retry" })).toBeVisible();
  // The transcript shows the failure, so the composer only announces it.
  expect(getComputedStyle(status.element()).position).toBe("absolute");
  await drop(box(), report);
  await expect.element(status).toHaveTextContent("File type not accepted: report.pdf");
  expect(getComputedStyle(status.element()).position).toBe("static");
});

test("a reply that starts outside the composer takes the names of refused files away", async () => {
  await render(<Owner accept=".csv" />);
  await drop(box(), report);
  await expect.element(status).toMatchTextContent(/report\.pdf/);
  await userEvent.click(page.getByRole("button", { name: "Regenerate" }));
  await expect.element(status).toHaveTextContent("Reply in progress");
  // Files that arrive during the reply are named until it ends.
  await drop(box(), report);
  await expect.element(page.getByText("Comparing")).toBeVisible();
  await expect.element(status).toMatchTextContent(/report\.pdf/);
});

test("long names keep their distance from the edges around them", async () => {
  await render(
    <div style={{ inlineSize: "18rem" }}>
      <Owner accept=".csv" />
    </div>,
  );
  const long = "readings that somebody exported from the station in autumn";
  await drop(box(), file(long + ".csv"), file(long + ".pdf", "application/pdf"));
  await expect.element(files.getByRole("listitem")).toHaveLength(1);
  const space = (inner: Element, outer: Element) => {
    const range = document.createRange();
    range.selectNodeContents(inner);
    const [text, edge] = [range.getBoundingClientRect(), outer.getBoundingClientRect()];
    return Math.min(text.top - edge.top, edge.bottom - text.bottom);
  };
  const chip = files.getByRole("listitem").element();
  expect(space(chip.querySelector("bdi")!, chip)).toBeGreaterThanOrEqual(4);
  expect(space(status.element(), box())).toBeGreaterThanOrEqual(4);
});

test("the message about other files can be translated", async () => {
  await render(<Composer {...host} accept=".csv" onAttach={quiet} />, { labels: circledLabels });
  await drop(box(), report);
  await expect.element(status).toHaveTextContent(circledLabels.chat.wrongType("report.pdf"));
});

test("without onAttach a drop stays with the page", async () => {
  await render(<Chat stream={endless} defaultMessages={history} />);
  for (const target of [transcript(), box()]) {
    expect(await drag("dragenter", target, carry(march))).toBe(false);
    expect(document.querySelector("[data-over]")).toBeNull();
    expect(await drag("drop", target, carry(march))).toBe(false);
  }
});

test("only files light up the box, wherever they are over the chat", async () => {
  await render(<Owner />);
  const lit = () => document.querySelector(".aq-prompt[data-over]") !== null;
  const words = new DataTransfer();
  words.setData("text/plain", "march");
  expect(await drag("dragenter", transcript(), words)).toBe(false);
  expect(lit()).toBe(false);
  const rest = getComputedStyle(box()).backgroundColor;
  await drag("dragenter", transcript(), carry(march));
  expect(lit()).toBe(true);
  expect(getComputedStyle(box()).backgroundColor).not.toBe(rest);
  expect(getComputedStyle(box()).outlineStyle).toBe("solid");
  await drag("dragenter", field.element(), carry(march), transcript());
  await drag("dragleave", transcript(), carry(march), field.element());
  expect(lit()).toBe(true);
  await drag("dragleave", field.element(), carry(march));
  expect(lit()).toBe(false);
});

test("files that arrive during a reply wait for the next question", async () => {
  const stream = vi.fn(endless);
  await render(<Owner stream={stream} />);
  await userEvent.fill(field, "Compare");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Comparing")).toBeVisible();
  await drop(transcript(), march);
  await expect.element(files).toMatchTextContent(/march\.csv/);
  await userEvent.click(page.getByRole("button", { name: "Stop" }));
  // The question stays in the transcript, because the composer has something newer.
  await expect.element(field).toHaveValue("");
  await userEvent.click(send);
  await expect
    .poll(() => stream.mock.lastCall?.[0])
    .toMatchObject({ prompt: "", attachments: [{ name: "march.csv" }] });
});

test("a composer that takes nothing at the moment still keeps the page", async () => {
  const attach = attached();
  const nothing = async (target: HTMLElement) => {
    expect(await drop(target, march)).toBe(true);
    expect(document.querySelector("[data-over]")).toBeNull();
    expect(attach).not.toHaveBeenCalled();
  };
  const { rerender } = await render(
    <fieldset disabled>
      <Composer {...host} onAttach={attach} />
    </fieldset>,
  );
  await nothing(box());
  await rerender(
    <Composer key="wait" {...host} defaultDraft="Compare" onSend={() => new Promise(quiet)} onAttach={attach} />,
  );
  await userEvent.click(send);
  await expect.element(page.getByText("Sending…")).toBeVisible();
  await nothing(box());
  await rerender(<Chat stream={endless} defaultMessages={history} onAttach={attach} />);
  await userEvent.click(page.getByRole("button", { name: "Edit question" }));
  // An edit keeps the files of its question.
  await expect.element(page.getByRole("textbox", { name: "Edit question" })).toHaveFocus();
  await nothing(document.querySelector<HTMLElement>(".aq-edit textarea")!);
  await nothing(transcript());
  await userEvent.click(page.getByRole("button", { name: "Cancel" }));
  await drop(transcript(), march);
  expect(names(attach)).toEqual([["march.csv"]]);
});

test("a file field among the controls keeps its files", async () => {
  const [attach, change] = [attached(), vi.fn()];
  await render(<Composer {...host} onAttach={attach} controls={<FileInput aria-label="Log" onChange={change} />} />);
  await drop(page.getByRole("button", { name: "Log" }).element(), march);
  expect(change).toHaveBeenCalledTimes(1);
  expect(attach).not.toHaveBeenCalled();
});

/** Paste into an element. Returns whether the page took the paste from the browser. */
function paste(target: Element, data: DataTransfer) {
  const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data });
  // Firefox copies only text into an event that a page creates.
  Object.defineProperty(event, "clipboardData", { value: data });
  return !target.dispatchEvent(event);
}
test("a picture from the clipboard is attached, and text stays text", async () => {
  const attach = attached();
  await render(<Chat stream={endless} defaultMessages={history} onAttach={attach} accept="image/*" />);
  const photo = file("image.png", "image/png");
  expect(paste(field.element(), carry(photo))).toBe(true);
  expect(names(attach)).toEqual([["image.png"]]);
  // Office applications add a picture of the cells or words that they copy.
  const both = carry(photo);
  both.setData("text/plain", "4 cm");
  const words = new DataTransfer();
  words.setData("text/plain", "4 cm");
  for (const data of [both, words]) expect(paste(field.element(), data)).toBe(false);
  // Elsewhere people do not write a message.
  expect(paste(transcript(), carry(photo))).toBe(false);
  expect(attach).toHaveBeenCalledTimes(1);
  expect(paste(field.element(), carry(march))).toBe(true);
  await expect.element(status).toHaveTextContent("File type not accepted: march.csv");
  expect(attach).toHaveBeenCalledTimes(1);
});
