"use client";
import { useEffect, useRef } from "react";

import { useLabels } from "../provider/localization.js";
import { type Ownership, useControllable } from "../state/model.js";
import { rootProps, type RootProps } from "../state/root.js";
import { contentsEnglish } from "./labels.js";
import { follow, type Tracking } from "./tracking.js";

export type TableOfContentsProps = Ownership<string | null, "active", "defaultActive"> &
  RootProps<HTMLElement> & {
    /** The sections in reading order. */
    items: readonly {
      /** The ID of the heading. */
      id: string;
      /** The text of the link. */
      label: string;
    }[];
    /** The ID of the current section when the application decides it. */
    active?: string | null;
    /**
     * The section that is current until the reader scrolls or follows a link.
     * @default null
     */
    defaultActive?: string | null;
    /** The heading of the list, which also names it. Defaults to the provider's `labels.tableOfContents.label`. */
    label?: string;
    /** Runs when another section becomes current, by scrolling, a link or the address. Null means none has begun. */
    onActiveChange?: (id: string | null) => void;
  };
export function TableOfContents({
  items,
  label: own,
  active,
  defaultActive,
  onActiveChange,
  ...rest
}: TableOfContentsProps) {
  const provided = useLabels("tableOfContents", contentsEnglish, undefined);
  const label = own ?? provided.label;
  const [current, request] = useControllable(active, defaultActive ?? null, onActiveChange);
  const shown = useRef(current);
  const tracking = useRef<Tracking>({ reported: current, chosen: current !== null, started: false, request });
  useEffect(() => {
    tracking.current.request = request;
    if (shown.current !== current) shown.current = tracking.current.reported = current;
  });
  const choose = useRef<(id: string) => void>(undefined);
  const key = JSON.stringify(items.map((item) => item.id));
  useEffect(() => {
    const following = follow(JSON.parse(key), tracking.current);
    choose.current = following.choose;
    return following.end;
  }, [key]);
  return (
    <nav aria-label={label} {...rootProps("aq-contents", rest)}>
      <strong>{label}</strong>
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <a
              onClick={(e) => {
                // Other clicks open the section elsewhere.
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) choose.current?.(item.id);
              }}
              href={"#" + encodeURIComponent(item.id)}
              aria-current={item.id === current ? "location" : undefined}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
