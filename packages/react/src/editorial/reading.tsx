"use client";
import { useEffect, useRef, type ReactNode } from "react";

import { StatusIndicator, type StatusIndicatorProps } from "../patterns/status-indicator.js";
import { useLabels } from "../provider/localization.js";
import { type Ownership, useControllable } from "../state/model.js";
import { rootProps, splitNames, type RootProps } from "../state/root.js";
import { progressEnglish } from "./labels.js";
import { observeAround, onScrollAround, scrollport } from "./scroll.js";
export interface CalloutProps extends RootProps<HTMLDivElement> {
  /** What the note is about, in a few words. */
  title: ReactNode;
  /** The note itself. */
  children: ReactNode;
  /**
   * What the note means, shown as a mark and a color.
   * @default "info"
   */
  tone?: StatusIndicatorProps["tone"];
}
export function Callout({ title, children, tone = "info", ...rest }: CalloutProps) {
  const [names, root] = splitNames(rest);
  return (
    // A name needs a role.
    <div
      {...rootProps("aq-callout", root)}
      {...(Object.keys(names).length ? { role: "note", ...names } : {})}
      data-tone={tone}
    >
      <StatusIndicator tone={tone}>{title}</StatusIndicator>
      <div>{children}</div>
    </div>
  );
}
export interface FigureProps extends RootProps<HTMLElement> {
  /** The image, chart or table. */
  children: ReactNode;
  /** What it shows. It also names the figure. */
  caption: ReactNode;
  /** Who made it, below the caption. */
  credit?: ReactNode;
}
export function Figure({ children, caption, credit, ...rest }: FigureProps) {
  return (
    <figure {...rootProps("aq-figure", rest)}>
      {children}
      <figcaption>
        {typeof caption === "string" ? <bdi>{caption}</bdi> : caption}
        {credit && <div>{typeof credit === "string" ? <bdi>{credit}</bdi> : credit}</div>}
      </figcaption>
    </figure>
  );
}
export type ReadingProgressProps = Ownership<number, "value", "defaultValue"> &
  RootProps<HTMLProgressElement> & {
    /** The ID of the article. It can scroll with the page, in a pane or by itself. */
    articleId: string;
    /** The percentage read when the application measures it, from 0 to 100. */
    value?: number;
    /**
     * The percentage shown until the article is measured.
     * @default 0
     */
    defaultValue?: number;
    /** The name of the bar. Defaults to the provider's `labels.readingProgress.label`. */
    label?: string;
    /** Runs with the whole percentage read, whenever it changes. */
    onChange?: (percent: number) => void;
  };
export function ReadingProgress({
  articleId,
  value,
  defaultValue,
  label: own,
  onChange,
  ...rest
}: ReadingProgressProps) {
  const provided = useLabels("readingProgress", progressEnglish, undefined);
  const [percent, set] = useControllable(value, defaultValue ?? 0, onChange);
  const update = useRef(set);
  useEffect(() => {
    update.current = set;
  });
  useEffect(() => {
    let article: HTMLElement | null = null;
    let inPane = false;
    let frame = 0,
      previous = -1;
    function measure() {
      const target = document.getElementById(articleId);
      if (article !== target) {
        article = target;
        previous = -1;
        observeAround(observer, article);
      }
      if (!article?.getClientRects().length) return;
      const port = scrollport(article);
      inPane = port.pane !== null;
      const box = article.getBoundingClientRect();
      // An article that scrolls by itself moves its content, not its box.
      const { top, height } =
        port.pane === article ? { top: port.top - port.offset, height: article.scrollHeight } : box;
      const read = port.top - top;
      const distance = height - port.height;
      const next =
        distance > 0 ? Math.min(100, Math.max(0, Math.round((100 * read) / distance))) : read >= distance ? 100 : 0;
      if (next !== previous) {
        previous = next;
        update.current(next);
      }
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    const observer = new ResizeObserver(schedule);
    observeAround(observer, null);
    const changes = new MutationObserver(() => {
      // Content added to a pane moves the article without resizing anything that is observed.
      if (inPane || !article?.isConnected || article.id !== articleId) schedule();
    });
    changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["id"] });
    const ended = new AbortController();
    onScrollAround(() => article, schedule, ended.signal);
    window.addEventListener("resize", schedule, { signal: ended.signal });
    measure();
    return () => {
      ended.abort();
      observer.disconnect();
      changes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [articleId]);
  return (
    <progress
      aria-label={own ?? provided.label}
      {...rootProps("aq-reading", rest)}
      value={Number.isFinite(percent) ? Math.max(0, Math.min(percent, 100)) : 0}
      max={100}
    />
  );
}
