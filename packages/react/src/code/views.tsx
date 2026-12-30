"use client";
import { useMemo } from "react";

import { useLabels, useLocale } from "../provider/localization.js";
import { useControllable, type Ownership } from "../state/model.js";
import { rootProps, splitAria, type RootProps } from "../state/root.js";
import { Tabs } from "../state/tabs.js";
import { Snippet, type CodeBlockProps } from "./block.js";
import { numberDiff, parseDiff, type DiffKind } from "./diff.js";
import { logEnglish, type CodeLabels, type LogViewerLabels } from "./labels.js";
import type { CodeToken } from "./tokens.js";
/** Root attributes go to the tabs with their panels, and ARIA attributes to the list of tabs. */
export type CodeTabsProps = Ownership<string, "value", "defaultValue"> &
  RootProps<HTMLDivElement> & {
    /** Names the list of tabs. */
    label: string;
    /** One CodeBlock for each tab, with its own filename. */
    files: readonly (CodeBlockProps & { filename: string })[];
    /** The filename of the open tab when the application decides it. */
    value?: string;
    /** The filename of the tab to start with. Defaults to the first file. */
    defaultValue?: string;
    /** Runs with the filename when the reader opens another tab. */
    onChange?: (filename: string) => void;
  };
export function CodeTabs({ label, files, value, defaultValue, onChange, id, ...rest }: CodeTabsProps) {
  const [aria, root] = splitAria(rest);
  const [file, set] = useControllable(value, defaultValue ?? files[0]?.filename ?? "", onChange);
  const current = files.some((f) => f.filename === file) ? file : value !== undefined ? null : files[0]?.filename;
  if (!files.length) return null;
  return (
    <Tabs
      {...rootProps("aq-code-tabs", root)}
      {...(id !== undefined && { id })}
      value={current ?? null}
      onChange={(next) => {
        if (next !== null) set(next);
      }}
      keepMounted
    >
      <Tabs.List aria-label={label} {...aria}>
        {files.map((f) => (
          <Tabs.Tab key={f.filename} value={f.filename}>
            <bdi className="aq-identifier">{f.filename}</bdi>
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {files.map((f) => (
        <Tabs.Panel style={{ paddingBlockStart: "var(--aq-space-xs)" }} value={f.filename} key={f.filename}>
          <Snippet tabbed {...f} />
        </Tabs.Panel>
      ))}
    </Tabs>
  );
}
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type DiffViewerProps = Without<
  CodeBlockProps,
  "tokens" | "highlight" | "startLine" | "lineNumbers" | "highlightLines"
> & {
  /**
   * Show the line numbers of the old and the new file, which the hunk headers give.
   * @default false
   */
  lineNumbers?: boolean;
  /**
   * The first line in both files, for a fragment without hunk headers.
   * @default 1
   */
  startLine?: number;
  /** The numbers of the lines to mark, as in the new file. */
  highlightLines?: readonly number[];
};
const tones: Record<DiffKind, NonNullable<CodeToken["tone"]>> = {
  context: "plain",
  addition: "addition",
  deletion: "deletion",
  hunk: "comment",
  header: "comment",
  note: "comment",
};
export function DiffViewer({ source, startLine = 1, ...props }: DiffViewerProps) {
  const lines = useMemo(() => parseDiff(source), [source]);
  const tokens = useMemo(() => lines.map(({ text, kind }) => ({ text, tone: tones[kind] })), [lines]);
  const diff = useMemo(() => {
    const places = numberDiff(lines, startLine);
    return lines.map(({ kind }, i) => ({
      ...places[i],
      change: kind === "addition" || kind === "deletion" ? kind : undefined,
    }));
  }, [lines, startLine]);
  return <Snippet {...props} source={source} tokens={tokens} diff={diff} />;
}
export type LogViewerProps = Without<CodeBlockProps, "source" | "startLine" | "tokens" | "highlight" | "labels"> & {
  /** Every line, oldest first. */
  lines: readonly string[];
  /**
   * How many of the newest lines to show and copy.
   * @default 200
   */
  limit?: number;
  /** Replace the provider's labels for this log. */
  labels?: CodeLabels & LogViewerLabels;
};
export function LogViewer({ lines, limit = 200, labels: own, ...props }: LogViewerProps) {
  const locale = useLocale();
  const english = useMemo(() => logEnglish(locale), [locale]);
  const labels = useLabels("logViewer", english, own);
  const visible = lines.slice(-Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 200));
  const omitted = lines.length - visible.length;
  return (
    <Snippet
      {...props}
      labels={{
        ...own,
        copy: omitted ? labels.copyVisible : labels.copy,
        region: own?.region ?? props.filename ?? labels.region,
      }}
      {...(omitted ? { summary: labels.range(visible.length, lines.length) } : {})}
      startLine={1 + omitted}
      highlight={false}
      source={visible.join("\n")}
    />
  );
}
