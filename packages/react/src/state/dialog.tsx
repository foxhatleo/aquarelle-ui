import type { ComponentProps } from "react";

import { headedBy, splitAria, type RootProps } from "./root.js";

/**
 * Props for the Modal inside a component of ours. Mantine spreads unknown props onto a wrapper without a role and sets
 * the dialog's name itself, so ARIA goes to the dialog where it is rendered. The rest belongs to the wrapper.
 */
export function dialogProps(rest: RootProps<HTMLDivElement>) {
  const [aria, { id, ...others }] = splitAria(rest);
  const root = id === undefined ? others : { ...others, id };
  if (!Object.keys(aria).length) return root;
  const renderRoot = (dialog: ComponentProps<"section">) => (
    <section {...dialog} aria-labelledby={undefined} {...headedBy(dialog["aria-labelledby"], aria)} />
  );
  return { ...root, attributes: { content: { renderRoot } } };
}
