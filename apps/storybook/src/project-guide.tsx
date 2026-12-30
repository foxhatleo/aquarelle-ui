import { ScrollRegion } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { Markdown } from "@storybook/addon-docs/blocks";
import { Children, isValidElement, use, type ComponentProps, type ReactNode } from "react";

import design from "../../../DESIGN.md?raw";
import accessibility from "../../../docs/ACCESSIBILITY.md?raw";
import conversation from "../../../docs/CONVERSATION.md?raw";
import customization from "../../../docs/customization.md?raw";
import integration from "../../../docs/INTEGRATION.md?raw";
import serverRendering from "../../../docs/server-rendering.md?raw";
import state from "../../../docs/STATE.md?raw";
import typography from "../../../docs/TYPOGRAPHY.md?raw";
import workflows from "../../../docs/WORKFLOWS.md?raw";
import { withGlobals } from "./catalog/links";
import { Settings } from "./catalog/settings";

/** The guides in the repository that are pages here too, by the name of the story. */
const guides = {
  accessibility,
  conversation,
  customization,
  design,
  integration,
  serverRendering,
  state,
  typography,
  workflows,
};
export type GuideName = keyof typeof guides;

// Where a link between the files leads in the catalog.
const pages: Record<string, string> = {
  "ACCESSIBILITY.md": "start-here--accessibility",
  "CONVERSATION.md": "start-here--conversation",
  "customization.md": "start-here--customization",
  "server-rendering.md": "start-here--server-rendering",
  "DESIGN.md": "start-here--design-principles",
  "INTEGRATION.md": "start-here--integration",
  "STATE.md": "start-here--state",
  "TYPOGRAPHY.md": "start-here--typography",
  "WORKFLOWS.md": "start-here--workflows",
  "chat-approval.tsx": "components-conversation-chat--approval",
  "chat-attachments.tsx": "components-conversation-chat--attachments",
  "collection.tsx": "workflows-station-records--overview",
  "conversation.tsx": "workflows-ai-conversation--overview",
  "developer.tsx": "workflows-code-and-changes--overview",
  "feedback-flow.tsx": "workflows-motion-and-feedback--overview",
  "markdown.tsx": "workflows-formatted-replies--overview",
  "research.tsx": "workflows-research-workspace--overview",
  "settings-flow.tsx": "workflows-survey-settings--overview",
  "transitions.tsx": "workflows-transitions--overview",
  "workspace.tsx": "workflows-field-inbox--overview",
};
const languages: Record<string, string> = { css: "CSS", html: "HTML", sh: "Shell", ts: "TypeScript", tsx: "TSX" };

function Link({ href = "", children }: ComponentProps<"a">) {
  const globals = use(Settings);
  if (href.startsWith("https://"))
    return (
      <a href={href} target="_top">
        {children}
      </a>
    );
  if (href.startsWith("#")) return <a href={href}>{children}</a>;
  const path = href.replace(/#.*/, "").replace(/^(\.\.\/)+/, "");
  const page = pages[path.split("/").at(-1)!];
  if (page)
    return (
      <a href={withGlobals("./?path=/story/" + page, globals)} target="_top">
        {children}
      </a>
    );
  // Other files of the repository have no page.
  return (
    <>
      {children} (<code>{path}</code>)
    </>
  );
}

function textOf(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
}

function Sample({ children }: ComponentProps<"pre">) {
  const code = Children.only(children);
  if (!isValidElement<{ className?: string }>(code)) return null;
  const language = /lang-(\w+)/.exec(code.props.className ?? "")?.[1] ?? "";
  return <CodeBlock language={languages[language] ?? language} source={textOf(code)} wrap showWrapControl={false} />;
}

function Columns({ children }: ComponentProps<"table">) {
  const [head] = Children.toArray(children);
  const names = isValidElement<{ children?: ReactNode }>(head) ? head.props.children : undefined;
  const cells = isValidElement<{ children?: ReactNode }>(names) ? Children.toArray(names.props.children) : [];
  return (
    <ScrollRegion
      label={cells
        .map((cell) => textOf(cell).trim())
        .filter(Boolean)
        .join(", ")}
    >
      <table>{children}</table>
    </ScrollRegion>
  );
}

// The IDs that GitHub gives headings, which the links in the files use.
const slugify = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replaceAll(" ", "-");

export function ProjectGuide({ name }: { name: GuideName }) {
  return (
    <div className="chapter project-guide">
      <div className="aq-eyebrow">Guide</div>
      <article className="aq-prose">
        <Markdown options={{ slugify, overrides: { a: Link, pre: Sample, table: Columns } }}>{guides[name]}</Markdown>
      </article>
    </div>
  );
}
