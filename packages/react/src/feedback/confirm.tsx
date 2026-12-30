"use client";
import { Group, Text } from "@mantine/core";
import { useIsomorphicEffect } from "@mantine/hooks";
import { useCallback, useRef, useState, useEffect, type MouseEvent, type ReactNode } from "react";

import { FailureMessage } from "../patterns/failure-message.js";
import { useLabels } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import { dialogProps } from "../state/dialog.js";
import { useDispose } from "../state/dispose.js";
import { focusOpener } from "../state/focus.js";
import { useControllable } from "../state/model.js";
import { Modal, type Visibility } from "../state/overlays.js";
import type { RootProps } from "../state/root.js";
import { confirmEnglish, type ConfirmDialogLabels } from "./labels.js";

/** Root attributes go to the wrapper of the dialog, and ARIA attributes to the dialog itself. */
export type ConfirmDialogProps = Visibility & {
  /** The question. It also names the dialog. */
  title: ReactNode;
  /** What happens on confirming, and whether it can be undone. */
  children: ReactNode;
  /** The action, such as "Archive". */
  confirmLabel: string;
  /**
   * Shown when `onConfirm` rejects. A function receives the reason and counts as handling it. Defaults to
   * `labels.error`.
   */
  errorMessage?: ReactNode | ((error: unknown) => ReactNode);
  /**
   * Use "danger" when confirming loses something.
   * @default "neutral"
   */
  tone?: "neutral" | "danger";
  /** Replace the provider's labels for this dialog. */
  labels?: ConfirmDialogLabels;
  /** Keep the dialog mounted until settlement. Hiding a slow operation does not abort it. */
  onConfirm: (signal: AbortSignal) => Promise<void> | void;
  /** Receives the reason of a rejection. Without it or a function in `errorMessage`, the console does. */
  onError?: (error: unknown) => void;
} & RootProps<HTMLDivElement>;

type Request = "opened" | "defaultOpened" | "onOpenedChange" | "onClose" | "onConfirm" | "onError";
function useConfirmation(props: { [K in Request]: ConfirmDialogProps[K] }) {
  const { opened, defaultOpened, onOpenedChange, onClose, onConfirm, onError = console.error } = props;
  const [open, set] = useControllable(opened, defaultOpened ?? false, onOpenedChange);
  const [phase, change] = useState<"idle" | "pending" | "slow" | "error" | "complete">("idle");
  const [hidden, hide] = useState(false);
  const [error, keep] = useState<unknown>();
  const finish = useRef(() => {});
  const report = useRef(onError);
  const lock = useRef<AbortController | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const resume = useRef<HTMLButtonElement>(null);
  useIsomorphicEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
  }, [open]);
  const busy = phase === "pending" || phase === "slow";

  if (!open && (phase !== "idle" || hidden)) {
    change("idle");
    hide(false);
  }
  useEffect(() => {
    finish.current = () => {
      set(false);
      onClose?.();
    };
    report.current = onError;
  });
  const abort = useCallback(() => {
    lock.current?.abort();
    lock.current = null;
  }, []);
  useEffect(() => {
    if (!open) abort();
  }, [open, abort]);
  useDispose(abort);
  useEffect(() => {
    if (phase !== "pending") return;
    // Offer a way out of a slow dialog without treating an uncertain write as a failure.
    const timer = setTimeout(() => change((value) => (value === "pending" ? "slow" : value)), 5000);
    return () => clearTimeout(timer);
  }, [phase]);

  async function submit() {
    if (!open || lock.current || phase === "complete") return;
    const task = new AbortController();
    lock.current = task;
    change("pending");
    try {
      await onConfirm(task.signal);
    } catch (reason) {
      if (task.signal.aborted) return;
      keep(() => reason);
      change("error");
      report.current(reason);
      return;
    } finally {
      if (lock.current === task) lock.current = null;
    }
    if (!task.signal.aborted) {
      // A controlled owner can acknowledge closure later. Keep a completed write locked until then.
      if (resume.current && resume.current === document.activeElement) opener.current?.focus({ preventScroll: true });
      change("complete");
      finish.current();
    }
  }
  function show(event?: MouseEvent<HTMLElement>) {
    focusOpener(event);
    if (hidden) {
      // Return focus through a persistent opener rather than the temporary resume action.
      opener.current?.focus({ preventScroll: true });
      hide(false);
    } else set(true);
  }
  /** Leaving a slow dialog keeps its task. A pending one cannot be left yet. */
  function leave() {
    if (phase === "slow") hide(true);
    else if (!lock.current) finish.current();
  }
  return { open, busy, phase, error, hidden, resume, show, leave, submit };
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    title,
    children,
    renderTrigger,
    confirmLabel,
    tone = "neutral",
    opened,
    defaultOpened,
    onOpenedChange,
    onClose,
    onConfirm,
    labels: own,
    errorMessage,
    // A function that explains the reason has handled it.
    onError = typeof errorMessage === "function" ? () => {} : undefined,
    ...rest
  } = props;
  const labels = useLabels("confirmDialog", confirmEnglish, own);
  const { open, busy, phase, error, hidden, resume, show, leave, submit } = useConfirmation({
    opened,
    defaultOpened,
    onOpenedChange,
    onClose,
    onConfirm,
    onError,
  });
  const pending = phase === "pending";
  const danger = tone === "danger";
  const complete = phase === "complete";
  const feedback =
    phase === "error" ? (
      <FailureMessage className="aq-confirm-status">
        <bdi>{typeof errorMessage === "function" ? errorMessage(error) : (errorMessage ?? labels.error)}</bdi>
      </FailureMessage>
    ) : (
      <Text component="output" size="sm" c="dimmed" className="aq-confirm-status">
        {complete && <bdi>{labels.complete}</bdi>}
        {busy && <bdi>{phase === "slow" && !hidden ? labels.slow : labels.pending}</bdi>}
      </Text>
    );
  return (
    <>
      {renderTrigger?.({ onClick: show, "aria-haspopup": "dialog", "aria-expanded": open && !hidden })}
      {hidden && (
        <Group>
          {feedback}
          {!renderTrigger && (
            <Button ref={resume} className="aq-flush" size="xs" variant="subtle" aria-haspopup="dialog" onClick={show}>
              {labels.resume}
            </Button>
          )}
        </Group>
      )}
      <Modal
        {...dialogProps(rest)}
        opened={open && !hidden}
        title={<bdi>{title}</bdi>}
        closeOnEscape={!pending}
        closeOnClickOutside={!pending}
        closeButtonProps={{ disabled: pending }}
        onClose={leave}
      >
        {typeof children === "string" ? <bdi>{children}</bdi> : children}
        <div className="aq-dialog-footer aq-confirm-actions">
          {!hidden && feedback}
          <Group gap="xs" justify="end">
            <Button
              variant="default"
              data-autofocus
              aria-disabled={pending}
              {...(pending ? { "data-disabled": true } : {})}
              onClick={leave}
            >
              {phase === "slow" ? labels.hide : labels.cancel}
            </Button>
            <Button
              {...(danger ? { variant: "light", color: "danger" } : { variant: "filled" })}
              loading={busy}
              aria-disabled={busy || complete}
              {...(complete ? { "data-disabled": true } : {})}
              onClick={submit}
            >
              {confirmLabel}
            </Button>
          </Group>
        </div>
      </Modal>
    </>
  );
}
