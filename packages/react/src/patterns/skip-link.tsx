import type { ReactNode } from "react";

import { rootProps, type RootProps } from "../state/root.js";

export interface SkipLinkProps extends RootProps<HTMLAnchorElement> {
  /** A `#` and the ID of the content. Give that element `tabIndex={-1}`, so that it takes the focus. */
  href: `#${string}`;
  /** The text of the link, which is on screen only while the link has focus. */
  children: ReactNode;
}

// A real fragment still works before hydration. Give the destination tabIndex={-1}.
export function SkipLink({ href, children, ...rest }: SkipLinkProps) {
  return (
    <a {...rootProps("aq-skip-link", rest)} href={href}>
      {children}
    </a>
  );
}
