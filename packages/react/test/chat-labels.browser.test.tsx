import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/chat/styles.css";
import "../src/code/styles.css";
import {
  Chat,
  Composer,
  Transcript,
  type ChatPart,
  type ChatStatus,
  type ComposerProps,
  type Message,
} from "../src/chat/index.js";
import type { CompleteLabels } from "../src/index.js";
import { render } from "./render.js";

// Everything in another language starts with this mark, so whatever lacks it was left in English.
const mark = "§";
const names = (name: string, text: string) => `${name} ${text}`;
const translated: CompleteLabels["chat"] = {
  user: "§Sie",
  assistant: "§Assistent",
  transcript: "§Unterhaltung",
  empty: "§Stellen Sie eine Frage.",
  sending: "§Antwort folgt",
  streaming: "§Antwort läuft",
  awaiting: "§Ihre Freigabe fehlt",
  complete: "§Antwort fertig",
  failed: "§Fehlgeschlagen",
  stopped: "§Angehalten",
  latest: "§Zum Ende",
  newContent: "§Neue Antwort",
  interrupted: "§Unterbrochen",
  unanswered: "§Ohne Antwort",
  retry: "§Noch einmal",
  restore: "§Vorige Fassung",
  prompt: "§Nachricht",
  placeholder: "§Fragen Sie etwas",
  send: "§Senden",
  stop: "§Anhalten",
  submitting: "§Wird gesendet",
  busy: "§Bitte warten",
  attachments: "§Dateien",
  removeFile: (name) => name + " entfernen",
  wrongType: (name) => "§Nicht erlaubt: " + name,
  copy: "§Kopieren",
  copied: "§Kopiert",
  copyFailed: "§Bitte von Hand kopieren",
  regenerate: "§Neu antworten",
  edit: "§Bearbeiten",
  editReplaces: "§Ersetzt den Rest",
  cancel: "§Abbrechen",
  newTab: "§Neuer Tab",
  reasoning: "§Überlegung",
  tools: {
    pending: "§Läuft",
    success: "§Erledigt",
    failed: "§Gescheitert",
    stopped: "§Gestoppt",
    awaiting: "§Wartet",
    denied: "§Abgelehnt",
  },
  approve: "§Freigeben",
  deny: "§Ablehnen",
  approveTool: names,
  denyTool: names,
  approved: "§Freigegeben",
};
const code: CompleteLabels["codeBlock"] = {
  wrap: "§Umbruch",
  copy: "§Code kopieren",
  copySample: names,
  copied: "§Kopiert",
  failed: "§Bitte von Hand",
  directionWarning: "§Richtungszeichen",
  region: "§Beispiel",
};
const german = { labels: { chat: translated, codeBlock: code } };

/** Every word on the page and in its names that is not in the language of the provider. */
function english() {
  const found: string[] = [];
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode())
    if (!node.parentElement!.closest("pre, textarea, style, script, .aq-source-host")) found.push(node.textContent!);
  // Mantine measures the text of a field in a hidden copy.
  for (const element of document.querySelectorAll(":is([aria-label], [title], [placeholder]):not([aria-hidden])"))
    for (const name of ["aria-label", "title", "placeholder"]) found.push(element.getAttribute(name) ?? "");
  return found.filter((text) => /\p{L}/u.test(text) && !text.includes(mark));
}

const quiet = () => {};
const actions = { onSend: () => true, onStop: quiet, onRetry: quiet };
const every = { ...actions, onRegenerate: quiet, onEdit: quiet, onRestore: quiet, onToolDecision: quiet };
const say = (id: string, author: Message["author"], ...parts: ChatPart[]): Message => ({ id, author, parts });
const text = (words: string): ChatPart => ({ type: "text", text: mark + words });
const tool = (status: "pending" | "success" | "failed" | "stopped" | "denied"): ChatPart => ({
  type: "tool",
  name: "§Station " + status,
  status,
});
const waiting: ChatPart = { type: "tool", id: "a", approvalId: "a", name: "§Löschen", status: "awaiting" };
const history: Message[] = [
  { ...say("asked", "user", text("Wie tief?")), interrupted: true },
  say("question", "user", text("Welche Station?"), { type: "file", name: "§log.csv", href: "https://example.org/a" }),
  {
    ...say(
      "answer",
      "assistant",
      { type: "reasoning", text: "§Vergleich" },
      text("South pier"),
      { type: "citation", title: "§Quelle", href: "https://example.org/b" },
      { type: "code", source: "depth = 4\u202e" },
      tool("pending"),
      tool("success"),
      tool("failed"),
      tool("stopped"),
      tool("denied"),
    ),
    interrupted: true,
  },
];

test("no English is left in a conversation once the provider translates it", async () => {
  const show = (status: ChatStatus, messages: readonly Message[] = history) => (
    <Chat {...every} showAuthor session={{ status, messages }} />
  );
  const { rerender } = await render(show("idle", []), german);
  expect(document.querySelector(".aq-begin")).toHaveTextContent("§Stellen Sie eine Frage.");
  expect(english()).toEqual([]);
  for (const status of ["sending", "streaming", "complete", "stopped", "failed"] as const) {
    await rerender(show(status));
    await expect.element(page.getByRole("status").last()).toHaveTextContent(translated[status] as string);
    expect(english(), status).toEqual([]);
  }
  await rerender(show("awaiting", [history[1]!, say("answer", "assistant", waiting)]));
  await expect.element(page.getByRole("button", { name: "§Löschen §Freigeben" })).toBeVisible();
  expect(english()).toEqual([]);
  await userEvent.click(page.getByRole("button", { name: "§Löschen §Freigeben" }));
  await expect.element(page.getByText("§Freigegeben")).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "§Bearbeiten" }));
  await expect.element(page.getByRole("button", { name: "§Abbrechen" })).toBeVisible();
  await expect.element(page.getByText("§Ersetzt den Rest")).toBeVisible();
  expect(english()).toEqual([]);
});

test("the composer speaks the language of its provider while a message waits", async () => {
  const files = [{ type: "file" as const, id: "a", name: "§log.csv" }];
  const props: ComposerProps = { ...actions, status: "idle", defaultDraft: "§Wie tief?", defaultAttachments: files };
  const { rerender } = await render(<Composer {...props} onSend={() => new Promise(() => {})} />, german);
  await expect.element(page.getByRole("list", { name: "§Dateien" })).toBeVisible();
  await expect.element(page.getByPlaceholder("§Fragen Sie etwas")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "§log.csv entfernen" })).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "§Senden" }));
  await expect.element(page.getByRole("status")).toHaveTextContent("§Wird gesendet");
  expect(english()).toEqual([]);
  await rerender(<Composer {...props} key="busy" status="streaming" />);
  await userEvent.click(page.getByRole("textbox"));
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("§Bitte warten");
  expect(english()).toEqual([]);
});

test("copying a reply is announced in the language of the provider", async () => {
  const write = vi.spyOn(navigator.clipboard, "writeText");
  onTestFinished(() => write.mockRestore());
  const messages = [history[1]!, say("answer", "assistant", text("South pier"))];
  await render(<Transcript messages={messages} />, german);
  const live = document.querySelector(".aq-reply-actions > [aria-live]")!;
  for (const [outcome, words] of [
    [() => Promise.reject(new Error("Not allowed")), "§Bitte von Hand kopieren"],
    [() => Promise.resolve(), "§Kopiert"],
  ] as const) {
    write.mockImplementationOnce(outcome);
    await userEvent.click(page.getByRole("button", { name: "§Kopieren" }));
    await vi.waitFor(() => expect(live.textContent).toBe(words));
  }
});

test("a chat replaces single words of the provider and an unset one changes nothing", async () => {
  const labels = { send: "Los", retry: undefined as never, tools: { denied: "Verworfen" } };
  await render(<Chat {...every} session={{ status: "failed", messages: history }} labels={labels} />, german);
  await expect.element(page.getByRole("button", { name: "Los" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "§Noch einmal" })).toBeVisible();
  await expect.element(page.getByText("Verworfen")).toBeVisible();
  await expect.element(page.getByText("§Gescheitert")).toBeVisible();
});

test("finished messages follow a provider that changes its language", async () => {
  const chat = <Chat {...actions} session={{ status: "idle", messages: history }} />;
  const { rerender } = await render(chat);
  await expect.element(page.getByRole("article", { name: "Assistant" })).toBeVisible();
  await rerender(chat, german);
  await expect.element(page.getByRole("article", { name: "§Assistent" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "§Beispiel §Code kopieren" })).toBeVisible();
  expect(english()).toEqual([]);
});

test("a field without a placeholder shows its name", async () => {
  await render(<Composer {...actions} status="idle" labels={{ prompt: "Frage" }} />);
  await expect.element(page.getByPlaceholder("Frage")).toHaveAccessibleName("Frage");
});
