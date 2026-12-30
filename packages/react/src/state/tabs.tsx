"use client";
import { durations, motion } from "@aquarelle-ui/tokens";
import {
  Tabs as BaseTabs,
  TabsList as BaseTabsList,
  type TabsListProps as BaseListProps,
  type TabsProps as BaseProps,
  useProps,
} from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";

import type { StrictProps } from "../components/props.js";
import { withStatics, type WithStatics } from "./statics.js";

export type TabsListProps = StrictProps<BaseListProps>;
export type TabsProps = StrictProps<BaseProps>;

const box = (element: Element) => element.getBoundingClientRect();
/**
 * Let the highlight arrive from the tab that had it. It is drawn on the current tab, so it is in place without this and
 * nothing has to follow a new size, a new tab or a page that loads. Only a change of the current tab starts a movement.
 */
function slideHighlight(list: HTMLDivElement | null) {
  if (!list) return;
  let last: { run: Animation; start: number; size: number; end: number; endSize: number } | undefined;
  const observer = new MutationObserver((changes) => {
    const before = changes.find(({ oldValue }) => oldValue === "true")?.target as HTMLElement | undefined;
    const tab = list.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
    const interrupted = last?.run.playState === "running" ? last : undefined;
    const progress = interrupted?.run.effect?.getComputedTiming().progress;
    last = undefined;
    // The box of an outlined tab is part of its panel and stays with it.
    if (!before || !tab || before === tab || tab.dataset.variant === "outline") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [outer, old, now] = [box(list), box(before), box(tab)];
    const vertical = list.getAttribute("aria-orientation") === "vertical";
    // In another row the highlight would cross the tabs between them.
    if (!old.width || Math.abs(vertical ? old.left - now.left : old.top - now.top) > 1) return;
    const [near, far, length] = vertical
      ? (["top", "bottom", "height"] as const)
      : (["left", "right", "width"] as const);
    let start = old[near] - outer[near],
      size = old[length];
    if (interrupted && progress != null) {
      // Go on from where the highlight is, not from the tab it was on its way to.
      start = interrupted.start + (interrupted.end - interrupted.start) * progress;
      size = interrupted.size + (interrupted.endSize - interrupted.size) * progress;
    }
    const end = now[near] - outer[near];
    const run = tab.animate(
      [
        { [near]: `${start - end}px`, [length]: `${size}px`, [far]: "auto" },
        { [near]: "0px", [length]: `${now[length]}px`, [far]: "auto" },
      ],
      { duration: durations.standard, easing: motion.ease, pseudoElement: "::after" },
    );
    last = { run, start, size, end, endSize: now[length] };
  });
  observer.observe(list, { subtree: true, attributeFilter: ["aria-selected"], attributeOldValue: true });
  return () => observer.disconnect();
}

function List({ ref, ...props }: TabsListProps) {
  const { style = {} } = useProps<TabsListProps, null>("TabsList", null, props);
  // The highlight lies below the tabs, but above the page.
  return <BaseTabsList {...props} style={[{ isolation: "isolate" }, style]} ref={useMergedRef(ref, slideHighlight)} />;
}
export const TabsList: WithStatics<TabsListProps, typeof BaseTabsList> = /* @__PURE__ */ withStatics(
  List,
  BaseTabsList,
);
function Root(props: TabsProps) {
  return <BaseTabs {...props} />;
}
const parts = { List: TabsList };
export const Tabs: WithStatics<TabsProps, typeof BaseTabs, typeof parts> = /* @__PURE__ */ withStatics(
  Root,
  BaseTabs,
  parts,
);
