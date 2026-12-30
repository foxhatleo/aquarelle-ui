"use client";
import { Group, TextInput } from "@mantine/core";
import { useId, type ReactNode } from "react";

import { editedValue, useEarlyInput } from "../state/hydration.js";
import { useControllable, type Ownership } from "../state/model.js";
import { rootProps, splitNames, type RootProps } from "../state/root.js";

export type CollectionToolbarProps = Ownership<string, "search", "defaultSearch"> &
  RootProps<HTMLDivElement> & {
    /** The label of the search field. */
    label: string;
    /** The search term when the application owns it. */
    search?: string;
    /**
     * The search term to start with.
     * @default ""
     */
    defaultSearch?: string;
    /** Runs with the new term whenever a reader edits it. */
    onSearchChange?: (term: string) => void;
    /** Actions or filters beside the search field. */
    children?: ReactNode;
  };
export function CollectionToolbar({
  label,
  search,
  defaultSearch,
  onSearchChange,
  children,
  ...rest
}: CollectionToolbarProps) {
  const [names, root] = splitNames(rest);
  const [term, set] = useControllable(search, defaultSearch ?? "", onSearchChange);
  const id = useId();
  useEarlyInput(() => editedValue(id), set);
  return (
    // A name needs a role, and a group keeps the field and the actions readable inside it.
    <Group
      align="end"
      {...rootProps("aq-toolbar", root)}
      {...(Object.keys(names).length ? { role: "group", ...names } : {})}
    >
      <TextInput id={id} type="search" label={label} value={term} onChange={(e) => set(e.currentTarget.value)} />
      {children}
    </Group>
  );
}
