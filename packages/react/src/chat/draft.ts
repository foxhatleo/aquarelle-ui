import { shallowEqual, useIsomorphicEffect } from "@mantine/hooks";
import { useCallback, useRef, useState, type Dispatch, type RefObject } from "react";

import { useDispose } from "../state/dispose.js";
import { useControllable } from "../state/model.js";
import type { Note } from "./attach.js";
import type { ComposerProps } from "./composer.js";
import { sameFiles, type ChatAttachment } from "./parts.js";
import type { ChatSettings, ChatStatus } from "./session.js";

/** Whether the host still has to accept or refuse a message. Its owner can hide what may not run meanwhile. */
export type Pending = readonly [boolean, Dispatch<boolean>];

function useSubmission([pending, wait]: Pending) {
  const operation = useRef<symbol | null>(null);
  const cancel = useCallback(() => {
    operation.current = null;
    wait(false);
  }, [wait]);
  useDispose(cancel);
  async function submit(send: () => boolean | Promise<boolean>, settle: (accepted: boolean) => void) {
    if (operation.current) return;
    const request = Symbol();
    operation.current = request;
    wait(true);
    let accepted = false;
    try {
      accepted = await send();
    } catch {
      // A rejected request has the same recovery path as a negative acknowledgement.
    }
    if (operation.current === request) {
      cancel();
      settle(accepted);
    }
  }
  return { pending, cancel, submit };
}

interface Content {
  text: string;
  files: readonly ChatAttachment[];
}
const none: Content = { text: "", files: [] };
const same = (a: Content, b: Content) => a.text === b.text && sameFiles(a.files, b.files);

/** The text and files of the composer. They are sent, cleared and restored together. */
function useContent(props: ComposerProps) {
  const { draft, defaultDraft, onDraftChange, attachments, defaultAttachments, onAttachmentsChange } = props;
  const [text, setText] = useControllable(draft, defaultDraft ?? "", onDraftChange);
  const [files, setFiles] = useControllable(attachments, defaultAttachments ?? none.files, onAttachmentsChange);
  const current = useRef({ text, files, setText, setFiles });
  useIsomorphicEffect(() => {
    current.current = { text, files, setText, setFiles };
  });
  function replace(next: Content) {
    const now = current.current;
    if (now.text !== next.text) now.setText(next.text);
    if (!sameFiles(now.files, next.files)) now.setFiles(next.files);
  }
  return { text, files, setText, setFiles, current, replace };
}

export function useDraft(
  props: ComposerProps,
  input: RefObject<HTMLTextAreaElement | null>,
  waits: Pending,
  say: Note[1],
  turn: number,
) {
  const { status, settings, onSend, onStop, onRetry } = props;
  const { text, files, setText, setFiles, current, replace } = useContent(props);
  const [latest, remember] = useState<(Content & { settings: ChatSettings | undefined; turn: number }) | null>(null);
  // After another request, the text that returned to the field is a new question. Only sending may clear it.
  const submitted = latest?.turn === turn ? latest : null;
  const [rejected, reject] = useState(false);
  const { pending, cancel, submit } = useSubmission(waits);
  // What was sent, until its reply starts or the reader changes the composer. It can still return.
  const backup = useRef<Content | null>(null);
  const selecting = useRef(false);
  const busy = status === "sending" || status === "streaming";
  const retry = status === "failed" || status === "stopped";
  // A reply that waits for approval is over as well. The next question can be asked.
  const ended = status === "complete" || status === "awaiting";
  const unchanged =
    retry && submitted !== null && same(submitted, { text, files }) && shallowEqual(submitted.settings, settings);
  const filled = text.trim() !== "" || files.length > 0;
  const canSend = !pending && filled;
  useIsomorphicEffect(() => {
    // The owner can change either one. Clearing them is part of sending.
    const sent = backup.current;
    if (sent && ((text && text !== sent.text) || (files.length && !sameFiles(files, sent.files))))
      backup.current = null;
    if (text && selecting.current) {
      selecting.current = false;
      input.current?.select();
    }
  }, [text, files, input]);
  function restore() {
    const previous = backup.current;
    backup.current = null;
    if (!previous || same(previous, current.current)) return false;
    replace(previous);
    return true;
  }
  function clearSubmitted() {
    if (backup.current) replace(none);
  }
  const was = useRef(status);
  // Only clear after acknowledgement. A synchronous failure may skip the busy state entirely.
  useIsomorphicEffect(() => {
    // A tab that shows the composer again runs this too. The outcome of an earlier turn must not end the wait for a new
    // message then, or hide that it was refused.
    const news = was.current !== status;
    if (!news && pending) return;
    if (retry || ended) cancel();
    if (retry) restore();
    // A refusal ends with the next status. A retry can start outside the composer, so the prompt that was restored for
    // it leaves the field here.
    if (news) reject(false);
    const wasBusy = was.current === "sending" || was.current === "streaming";
    // A note lasts through a reply that was already running, and no other.
    if (!busy || !wasBusy) say(false);
    if (busy && submitted && same(submitted, { text, files })) backup.current = submitted;
    if (busy || ended) clearSubmitted();
    // Once a reply has started, its question stays in the transcript. Retry is offered there.
    if (status === "streaming" || ended) {
      backup.current = null;
      remember(null);
    }
    // Another conversation took the place of this one. Its owner may also pass through idle while it accepts a message.
    was.current = status;
    if (status === "idle" && (wasBusy || !pending)) {
      cancel();
      backup.current = null;
      remember(null);
    }
  }, [busy, retry, ended, status, cancel]);
  function touch() {
    backup.current = null;
    selecting.current = false;
    remember(null);
    reject(false);
    say(false);
  }
  function edit(value: string) {
    touch();
    setText(value);
  }
  function remove(id: string) {
    touch();
    setFiles(files.filter((file) => file.id !== id));
  }
  function send() {
    say(busy && filled);
    if (busy || !canSend) return;
    // The prompt that failed, as it was. Repeat that turn instead of asking twice.
    if (unchanged) return onRetry();
    const snapshot = settings && Object.freeze({ ...settings });
    remember({ text, files, settings: snapshot, turn });
    backup.current = { text, files };
    reject(false);
    return submit(
      () => {
        if (files.length) return onSend(text, snapshot, files);
        return snapshot ? onSend(text, snapshot) : onSend(text);
      },
      (accepted) => {
        // The host can acknowledge receipt while work is still in flight. Keep recovery until completion.
        if (accepted) clearSubmitted();
        else {
          restore();
          reject(true);
          // Nothing was asked, so there is no turn to repeat. Enter offers the message again.
          remember(null);
        }
      },
    );
  }
  function stop() {
    cancel();
    // Whoever stops a question usually wants to ask another. Typing replaces the restored text.
    selecting.current = restore();
    onStop();
  }
  const waiting = pending && !busy;
  // A refusal is newer than the outcome of the last turn.
  const refused = rejected && !busy && !waiting;
  const phase: ChatStatus = waiting ? "sending" : refused ? "failed" : status;
  return { text, files, edit, remove, send, stop, busy, canSend, waiting, refused, phase };
}
