import { Anchor, Group, Title } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { use } from "react";
import type { ReactNode } from "react";

import { sourceComponents, pageUrl, withGlobals } from "./catalog/links";
import { Settings } from "./catalog/settings";

function Related({ code }: { code: string }) {
  const globals = use(Settings);
  const names = sourceComponents(code);
  return !names.length ? null : (
    <details className="example">
      <summary>Components used ({names.length})</summary>
      <Group component="nav" aria-label="Component documentation" gap="sm" my="sm">
        {names.map((name) => (
          <Anchor size="sm" target="_top" key={name} href={withGlobals(pageUrl(name), globals)}>
            {name}
          </Anchor>
        ))}
      </Group>
    </details>
  );
}
/** A link to another page of the catalog. The settings of the toolbar stay as they are. */
export function PageLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={withGlobals(href, use(Settings))} target="_top">
      {children}
    </a>
  );
}
export function Source({
  code,
  label = "View source",
  open = false,
  links = false,
}: {
  code: string;
  label?: string;
  open?: boolean;
  links?: boolean;
}) {
  return (
    <>
      {links && <Related code={code} />}
      <details open={open} className="example">
        <summary>{label}</summary>
        <CodeBlock language="TSX" source={code} defaultWrap />
      </details>
    </>
  );
}

export function Chapter({
  section = "Components",
  measure,
  title,
  description,
  children,
  hint,
  source,
}: {
  section?: string;
  measure?: "page" | "column";
  title: string;
  description: ReactNode;
  children: ReactNode;
  hint?: ReactNode;
  source?: string;
}) {
  return (
    <div className="chapter" data-measure={measure}>
      <div className="aq-eyebrow">{section}</div>
      <Title>{title}</Title>
      <p className="aq-prose lede">{description}</p>
      {children}
      {hint && <p className="aq-prose hint">{hint}</p>}
      {source && <Source links code={source} />}
    </div>
  );
}
