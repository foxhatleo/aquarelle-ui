import { useId, type ReactNode } from "react";

import { headedBy, rootProps, splitNames, type RootProps } from "../state/root.js";

export interface EmptyStateProps extends RootProps {
  /** What is missing, as a heading. It also names the section. */
  title: ReactNode;
  /** The heading level that fits the surrounding page. */
  order: 2 | 3 | 4 | 5 | 6;
  /** Why it is missing, or what to do next. */
  children: ReactNode;
  /** A button or link below the text that does it. */
  action?: ReactNode;
}

export function EmptyState({ title, order, children, action, ...rest }: EmptyStateProps) {
  const id = useId();
  const [names, root] = splitNames(rest);
  const Heading = `h${order}` as const;
  return (
    <section {...rootProps("aq-empty", root)} {...headedBy(id, names)}>
      <Heading id={id} className="aq-empty-title aq-hyphenate">
        {title}
      </Heading>
      <div>{children}</div>
      {action}
    </section>
  );
}
