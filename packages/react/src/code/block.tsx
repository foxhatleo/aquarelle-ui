"use client";
import { useMemo } from "react";

import { ScrollRegion } from "../patterns/scroll-region.js";
import { useLabels, type CompleteLabels } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import { useControllable, type Ownership } from "../state/model.js";
import { rootProps, splitNames, splitRoot, type RootProps } from "../state/root.js";
import { useCopy } from "./copy.js";
import type { DiffPlace } from "./diff.js";
import { highlightable } from "./highlight.js";
import { codeEnglish, type CodeLabels } from "./labels.js";
import { Line } from "./line.js";
import { linesOf, tokenLines, type CodeToken } from "./tokens.js";
import { useHighlight } from "./use-highlight.js";

export type { CodeLabels, CodeToken };

/** Root attributes go to the panel around the code and its toolbar. */
export type CodeBlockProps = Ownership<boolean, "wrap", "defaultWrap"> &
  RootProps<HTMLDivElement> & {
    /** The exact text to show and copy. */
    source: string;
    /** Shown above the code. It also names the copy button and the region that scrolls. */
    filename?: string;
    /**
     * The language, shown beside the filename or in place of it. A name or file extension such as "TypeScript", "tsx" or
     * "py" also colors the code, once its grammar has loaded.
     */
    language?: string;
    /**
     * Color the code by its `language`. Code in an unknown language, or longer than 50,000 characters, stays plain.
     * @default true
     */
    highlight?: boolean;
    /**
     * The source in colored pieces, in place of the automatic colors. Together they have to equal `source`, or it is
     * shown as plain text. `highlightCode` makes them on a server.
     */
    tokens?: readonly CodeToken[];
    /** Whether long lines wrap when the application decides it. */
    wrap?: boolean;
    /**
     * Whether long lines wrap at the start.
     * @default false
     */
    defaultWrap?: boolean;
    /** Hide the toggle when the host fixes how short excerpts wrap.
     * @default true
     */
    showWrapControl?: boolean;
    /** Runs when the reader turns wrapping on or off. */
    onWrapChange?: (wrap: boolean) => void;
    /** Replace the provider's labels for this block. */
    labels?: CodeLabels;
    /**
     * The number of the first line, for an excerpt.
     * @default 1
     */
    startLine?: number;
    /**
     * Show line numbers. They are left out of selections and copies.
     * @default false
     */
    lineNumbers?: boolean;
    /** The numbers of the lines to mark, counted from `startLine`. */
    highlightLines?: readonly number[];
  };
export interface DiffRow extends DiffPlace {
  change?: "addition" | "deletion" | undefined;
}
/** Write line numbers at one width, so that the code starts at the same column in every row. */
function numbered(rows: readonly DiffPlace[], sides: readonly (keyof DiffPlace)[]) {
  const last = rows.reduce((most, row) => Math.max(most, row.before ?? 0, row.after ?? 0), 0);
  const width = Math.max(3, String(last).length);
  return rows.map((row) => sides.map((side) => String(row[side] ?? "").padStart(width)).join("  "));
}
function Clipboard({
  source,
  labels,
  name,
}: {
  source: string;
  labels: CompleteLabels["codeBlock"];
  /** The accessible name of the button. */
  name: string;
}) {
  const { copy, copied } = useCopy(source);
  return (
    <>
      <Button variant="default" size="xs" onClick={copy} aria-label={name}>
        <span className="aq-copy-label" aria-hidden="true">
          <span data-visible={!copied}>{labels.copy}</span>
          <span data-visible={!!copied}>{labels.copied}</span>
        </span>
      </Button>
      <output className={copied ? "aq-copy-success" : undefined}>
        {copied !== undefined && (copied ? labels.copied : labels.failed)}
      </output>
    </>
  );
}
export function CodeBlock(props: CodeBlockProps) {
  return <Snippet {...props} />;
}
export function Snippet({
  tabbed,
  summary,
  source,
  filename,
  language,
  wrap,
  defaultWrap,
  showWrapControl = true,
  onWrapChange,
  highlight = true,
  tokens,
  labels: own,
  lineNumbers,
  highlightLines,
  startLine = 1,
  diff,
  ...rest
}: CodeBlockProps & { tabbed?: boolean; summary?: string; diff?: readonly DiffRow[] }) {
  const labels = useLabels("codeBlock", codeEnglish, own);
  const [names, root] = splitNames(splitRoot<HTMLDivElement, typeof rest>(rest)[0]);
  const [wrapped, set] = useControllable(wrap, defaultWrap ?? false, onWrapChange);
  // The rows are there before the colors, so that nothing moves when these arrive.
  const known = highlight && !tokens ? highlightable(source, language) : undefined;
  const split = Boolean(known || tokens || lineNumbers || highlightLines);
  const rows = useMemo(() => (split ? linesOf(source) : []), [source, split]);
  const supplied = useMemo(() => tokens && tokenLines(source, tokens), [source, tokens]);
  const found = useHighlight(rows, known);
  const colored = supplied ?? found;
  const places: readonly DiffRow[] = diff ?? rows.map((_, i) => ({ after: i + startLine }));
  const numbers = lineNumbers ? numbered(places, diff ? ["before", "after"] : ["after"]) : [];
  const marks = new Set(highlightLines);
  const region = own?.region ?? filename ?? language ?? labels.region;
  // A block that words its own button has named it.
  const copyName = own?.copySample ? undefined : own?.copy;
  return (
    // A name needs a role, and a group keeps the actions and the code readable inside it.
    <div
      {...rootProps("aq-snippet", root)}
      {...(Object.keys(names).length ? { role: "group", ...names } : {})}
      data-wrap={wrapped}
    >
      <div className="aq-snippet-tools">
        {(!tabbed || language) && (
          <div className="aq-snippet-name">
            {!tabbed && (
              <bdi className={filename != null ? "aq-identifier" : undefined}>{filename ?? language ?? region}</bdi>
            )}
            {filename && language && <span>{language}</span>}
            {summary && (
              <span>
                <bdi>{summary}</bdi>
              </span>
            )}
          </div>
        )}
        <div className="aq-snippet-actions">
          {showWrapControl && (
            <Button
              aria-pressed={wrapped}
              variant={wrapped ? "light" : "subtle"}
              size="xs"
              onClick={() => set(!wrapped)}
            >
              {labels.wrap}
            </Button>
          )}
          <Clipboard source={source} labels={labels} name={copyName ?? labels.copySample(region, labels.copy)} />
        </div>
      </div>
      {/[\u202a-\u202e\u2066-\u2069\u200e\u200f\u061c]/u.test(source) && (
        <div className="aq-bidi">{labels.directionWarning}</div>
      )}
      <ScrollRegion label={region}>
        <pre dir="ltr">
          <code>
            {split
              ? rows.map((text, i) => (
                  <Line
                    key={i}
                    text={text}
                    tokens={colored[i]}
                    number={lineNumbers ? numbers[i] : undefined}
                    change={places[i]?.change}
                    marked={marks.has(places[i]?.after ?? NaN)}
                    broken={i < rows.length - 1 || source.endsWith("\n")}
                  />
                ))
              : source}
          </code>
        </pre>
      </ScrollRegion>
    </div>
  );
}
