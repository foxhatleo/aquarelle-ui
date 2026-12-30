import { ScrollRegion, VisuallyHidden } from "@aquarelle-ui/react";
import { Chat, type ChatStream, type Message, type RenderPart } from "@aquarelle-ui/react/chat";
import { CodeBlock } from "@aquarelle-ui/react/code";
import {
  createContext,
  createElement,
  memo,
  use,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

import "@aquarelle-ui/prose/styles.css";

// Translate these with the rest of your application.
const labels = { newTab: "Opens in a new tab", image: "Image", done: "Done", open: "To do" };

type Element = NonNullable<ExtraProps["node"]>;
const words = (node: Element): string =>
  node.children
    .map((child) => (child.type === "element" ? words(child) : "value" in child ? child.value : ""))
    .join("");

// Like the links of a chat, these lead to websites or to a place on this page. Any other address leaves only the text.
const safe = (url: string) => (/^(https?:\/\/|#)/i.test(url) ? url : undefined);
const Linked = createContext(false);
function Link({ href, children, id, "aria-label": label }: ComponentProps<"a">) {
  // An image can stand inside a link, and a link cannot.
  if (!href || use(Linked)) return <>{children}</>;
  const away = !href.startsWith("#");
  return (
    <Linked value>
      <a id={id} aria-label={label} href={href} {...(away ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
        {away && <VisuallyHidden> {labels.newTab}</VisuallyHidden>}
      </a>
    </Linked>
  );
}

// Text keeps the measure for reading, while tables and code use the whole column. Each block finds its own direction.
const measure = "var(--aq-reading-measure)";
const text = { style: { maxInlineSize: measure, unicodeBidi: "plaintext" } } as const;
const group = { style: { maxInlineSize: measure }, dir: "auto" } as const;
// An article sets its quotations larger, which would outrank the headings of a reply.
const quote = { ...group, style: { ...group.style, fontSize: "1em" } } as const;
const as = (tag: string, own: typeof text | typeof group | typeof quote) =>
  function Block({ children, start }: { children?: ReactNode; start?: number | undefined }) {
    return createElement(tag, { ...own, start }, children);
  };

// Defined once. A component made while rendering is a new one each time, and would replace its part of the page.
const components: Components = {
  // The title of the page is the only first level.
  h1: as("h2", text),
  h2: as("h2", text),
  h3: as("h3", text),
  h4: as("h4", text),
  h5: as("h4", text),
  h6: as("h4", text),
  p: as("p", text),
  ul: as("ul", group),
  ol: as("ol", group),
  blockquote: as("blockquote", quote),
  a: Link,
  // Loading an image tells its server who reads the chat, so the reader opens it.
  img: ({ src, alt }) => <Link href={String(src ?? "")}>{alt || labels.image}</Link>,
  input: ({ checked }) => (
    <input type="checkbox" disabled checked={checked} aria-label={checked ? labels.done : labels.open} />
  ),
  pre({ node }) {
    const code = node!.children[0] as Element;
    const language = /language-(\S+)/.exec(String(code.properties.className))?.[1];
    const source = words(code).replace(/\n$/, "");
    return <CodeBlock source={source} {...(language ? { language } : {})} wrap showWrapControl={false} />;
  },
  table({ node, children }) {
    // Named after its columns.
    const [head] = node!.children.filter((child) => child.type === "element");
    return (
      <ScrollRegion
        label={words(head!)
          .trim()
          .replace(/\s*\n\s*/g, ", ")}
      >
        <table dir="auto">{children}</table>
      </ScrollRegion>
    );
  },
};
const plugins = [remarkGfm];

// The styles of an article at the size of a message.
const compact = {
  "--aq-reading-size": "var(--aq-type-md)",
  "--aq-reading-leading": "var(--aq-leading-relaxed)",
  "--aq-font-serif": "var(--aq-font-sans)",
  "--aq-h2-size": "var(--aq-type-lg)",
  "--aq-h2-tracking": "normal",
  "--aq-h3-size": "var(--aq-type-md)",
  "--aq-h3-tracking": "normal",
  "--aq-h4-size": "var(--aq-type-md)",
  "--aq-space-xl": "var(--aq-space-lg)",
  maxInlineSize: "none",
} as CSSProperties;

// A reply can have text before and after a tool. Only the text that grows is read again.
const Reply = memo(function Reply({ id, source }: { id: string; source: string }) {
  return (
    <div className="aq-prose" style={compact}>
      {/* HTML is shown as text. Do not add a plugin that renders it. */}
      <Markdown
        remarkPlugins={plugins}
        remarkRehypeOptions={{ clobberPrefix: id + "-" }}
        components={components}
        urlTransform={safe}
      >
        {source}
      </Markdown>
    </div>
  );
});

/** Formats the text of replies. Questions stay as they were typed. */
export const renderMarkdown: RenderPart = (part, { author, id }) =>
  part.type === "text" && author === "assistant" && part.text.trim() ? <Reply id={id} source={part.text} /> : undefined;

// Escapes, code, emphasis, and the parts of a link or image with its address and title.
const marks = /\\.?|`+|\*+|_+|~~+|~$|!?\[|!$|\](\([^)\s]*(\s+("[^"]*"?\s*)?)?\)?)?/g;
const letter = /[\p{L}\p{N}]/u;
// A mark that waits longer than this for its counterpart, as in *.csv, counts as plain text.
const patience = 80;
const waited = (held: string) => held.length > patience && held.replace(/\]\([^)\s]*\)?/g, "").length > patience;

/** How much of a line can be shown now, which is all before the first mark that still waits for its counterpart. */
function settledLine(line: string) {
  const open: { mark: string; size: number; at: number; end: number }[] = [];
  const scan = new RegExp(marks);
  for (;;) {
    const found = scan.exec(line);
    const at = found?.index ?? line.length;
    const [first] = open;
    if (first && waited(line.slice(first.at, at))) {
      scan.lastIndex = first.end;
      open.length = 0;
      continue;
    }
    if (!found) return first?.at ?? at;
    const [run] = found;
    const mark = run[0]!;
    const end = scan.lastIndex;
    // The next character decides what this is. Only an escape and a complete address are certain.
    if (end === line.length && !/^\\.|\)$/.test(run)) return first?.at ?? at;
    if (mark === "`") {
      const close = line.slice(end).search(new RegExp("(?<!`)" + run + "(?!`)"));
      if (close < 0) open.push({ mark, size: 1, at, end });
      scan.lastIndex = close < 0 ? line.length : end + close + run.length;
      if (close >= 0 && scan.lastIndex === line.length) return first?.at ?? at;
    } else if (run.endsWith("[")) open.push({ mark: "[", size: 1, at, end });
    else if (mark === "]") {
      const start = open.findLastIndex((other) => other.mark === "[");
      if (start >= 0) open.length = start;
    } else if (/[*_~]/.test(mark)) {
      const before = line[at - 1] ?? " ";
      const after = line[end]!;
      const inWord = mark === "_" && letter.test(before) && letter.test(after);
      let size = inWord ? 0 : run.length;
      if (/\S/.test(before) && (letter.test(before) || !letter.test(after)))
        for (let i; size && (i = open.findLastIndex((other) => other.mark === mark)) >= 0;) {
          const used = Math.min(size, open[i]!.size);
          size -= used;
          open[i]!.size -= used;
          open.length = open[i]!.size ? i + 1 : i;
        }
      if (size && /\S/.test(after) && (letter.test(after) || !letter.test(before))) open.push({ mark, size, at, end });
    }
  }
}

/** How much of a text can be shown now, because the rest of it cannot turn that into something else. */
function settled(source: string) {
  const start = source.lastIndexOf("\n") + 1;
  const line = source.slice(start);
  const lines = source.slice(0, start).split("\n").slice(0, -1);
  let fence = "";
  for (const earlier of lines) {
    const [, mark = "", rest = ""] = /^\s*(`{3,}(?!.*`)|~{3,})(.*)/.exec(earlier) ?? [];
    if (!fence) fence = mark;
    else if (mark.startsWith(fence) && !rest.trim()) fence = "";
  }
  if (fence) return /^\s*[`~]*$/.test(line) ? start : source.length;
  // The first row is a paragraph until the line below it is complete.
  const rows = lines.length - 1 - lines.findLastIndex((earlier) => !/^\s*\|/.test(earlier));
  if (/^\s*(\||$)/.test(line) && rows === 1) return start - lines.at(-1)!.length - 1;
  if (/^\s*\|/.test(line) && rows === 0) return start;
  // A dash starts a list, but below a paragraph it makes that a heading. So wait for the first word, or for all of a fence.
  if (/^([\s\d.)>#*+\-=_~`|]*(\[[ x]?\]?\s*)?|\s*(```|~~~).*)$/i.test(line)) return start;
  const lead = /^[\s>#*+-]*\s/.exec(line)?.[0].length ?? 0;
  return start + lead + settledLine(line.slice(lead));
}

/**
 * Holds back the end of a reply while its Markdown is incomplete, so that no raw marks flash by and nothing on the page
 * is replaced. A mark without a counterpart holds back a short stretch of its line at most.
 */
export const steady = (stream: ChatStream): ChatStream =>
  async function* (request) {
    let source = "";
    let shown = 0;
    const rest = () => {
      const end = source.slice(shown);
      source = "";
      shown = 0;
      return end;
    };
    try {
      for await (const part of stream(request)) {
        if (typeof part !== "string") {
          yield rest();
          yield part;
          continue;
        }
        source += part;
        const ready = settled(source);
        if (ready <= shown) continue;
        yield source.slice(shown, ready);
        shown = ready;
      }
    } catch (error) {
      // A reply that breaks off keeps everything that arrived.
      yield rest();
      throw error;
    }
    yield rest();
  };

const report = `## July at three stations

The two shallow stations warmed by **more than 2 °C**. South Pier, the deepest one, changed little.

| Station | Depth (cm) | June (°C) | July (°C) | Change (°C) |
| --- | ---: | ---: | ---: | ---: |
| Heron Point | 4 | 15.2 | 17.9 | +2.7 |
| Mill Creek | 6 | 15.6 | 18.1 | +2.5 |
| South Pier | 28 | 13.4 | 14.0 | +0.6 |

### Before you publish

1. Compare the same stations in both months.
2. Leave out readings marked \`uncertain\`.
3. Read how [depth affects temperature](https://www.usgs.gov/special-topics/water-science-school/science/temperature-and-water).`;

const replies: Record<string, string> = {
  "Plan the next visit": `## Next visit

Start at *South Pier* and finish before high water:
- [x] Charge the thermometer
- [ ] Calibrate it against the **reference probe**
- [ ] Take three readings at each station

> The path to Heron Point floods within an hour of low water.

Write each reading down before you move on.`,
  "Show the filter": `This keeps the stations deeper than 8 cm:

\`\`\`ts
const deep = stations.filter(({ depth }) => depth > 8);
const change = deep.map(({ june, july }) => july - june);
\`\`\`

Run it on \`stations.json\` from the last visit.`,
};

const history: Message[] = [{ id: "july", author: "assistant", parts: [{ type: "text", text: report }] }];

/** Stands in for a model. It answers with the Markdown of the question, a few characters at a time. */
const sample: ChatStream = async function* ({ prompt, signal }) {
  for (const [fragment] of (replies[prompt] ?? prompt).matchAll(/.{1,3}/gsu)) {
    await new Promise((resolve) => setTimeout(resolve, 12));
    signal.throwIfAborted();
    yield fragment;
  }
};
const stream = steady(sample);

export function Example() {
  return (
    <Chat stream={stream} defaultMessages={history} renderPart={renderMarkdown} suggestions={Object.keys(replies)} />
  );
}
