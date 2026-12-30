"use client";
import { useDebouncedValue } from "@mantine/hooks";
import { useState } from "react";

import { useLatestQuery } from "../data/latest.js";
import type { AsyncChoiceProps, Choice } from "./async-choice.js";

const none: readonly Choice[] = [];

interface Request {
  term: string;
  load: AsyncChoiceProps["load"];
  /** How long to wait for another change of the term, in milliseconds. */
  pause: number;
  /** How many choices to show at first, and how many each request for more adds. */
  limit: number;
  source: string | undefined;
  /** What the first term has already found. */
  initial: readonly Choice[] | undefined;
}
/** Ask once typing pauses. The last choices stay until new ones arrive, so the list neither blinks nor moves. */
export function useChoices({ term, load, pause, limit, source, initial }: Request) {
  const [settled] = useDebouncedValue(term, pause);
  const asked = pause > 0 ? settled : term;
  const key = JSON.stringify([source, asked]);
  // Only the first render reads the option, so its key is the right one.
  const result = useLatestQuery(key, (signal) => load(asked, signal), initial && { initial: { key, data: initial } });
  const [last, keep] = useState<{ source: string | undefined; choices: readonly Choice[] }>();
  const ready = result.status === "ready" ? result.data : undefined;
  if (ready && (last?.choices !== ready || last.source !== source)) keep({ source, choices: ready });
  // After a failure the old choices would answer another question than the one on the screen.
  if (result.status === "failed" && last) keep(undefined);
  const choices = ready ?? (last && last.source === source ? last.choices : none);

  const [longer, lengthen] = useState({ choices, added: 0 });
  const added = longer.choices === choices ? longer.added : 0;
  const step = Math.max(1, limit);
  const visible = choices.slice(0, step + added);
  return {
    status: asked === term ? result.status : "pending",
    choices,
    visible,
    showMore: visible.length < choices.length ? () => lengthen({ choices, added: added + step }) : undefined,
    retry: result.retry,
  };
}

interface Selection extends Pick<Request, "source"> {
  choice: string | null;
  choices: readonly Choice[];
  visible: readonly Choice[];
  getLabel: ((value: string) => string | undefined) | undefined;
}
/** Whether a choice is filtered out or past the limit, and the name it had when it was last on the page. */
export function useSelection({ choice, choices, visible, source, getLabel }: Selection) {
  const current = choices.find((item) => item.value === choice);
  const [last, remember] = useState<{ source: string | undefined; item: Choice }>();
  if (current && (current !== last?.item || last.source !== source)) remember({ source, item: current });
  if (choice === null || (current && visible.includes(current))) return { hidden: false };
  const known = last && last.source === source && last.item.value === choice ? last.item.label : undefined;
  return { hidden: true, name: current?.label ?? getLabel?.(choice) ?? known };
}
