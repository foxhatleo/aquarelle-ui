export type ChatPart =
  | {
      /** Words of the question or the reply. */
      type: "text";
      /** Plain text. A blank line starts a new paragraph. */
      text: string;
    }
  | {
      /** A code sample with a button that copies it. */
      type: "code";
      /** The exact text to show and copy. */
      source: string;
      /** The language, shown beside the filename or in place of it. A known one, such as "tsx" or "Python", adds colors. */
      language?: string;
      /** Shown above the code. It also names the copy button. */
      filename?: string;
    }
  | {
      /** A source that the reply relies on. */
      type: "citation";
      /** The title of the source, which becomes the link. */
      title: string;
      /** An http or https address, or a `#` and an ID on this page. For any other one the title is plain text. */
      href: string;
    }
  | {
      /** What the model thought before it answered. The reader opens it. */
      type: "reasoning";
      /** Plain text. A blank line starts a new paragraph. */
      text: string;
    }
  | {
      /** A file that belongs to the message. */
      type: "file";
      /** The name of the file, and the description of an image. */
      name: string;
      /** The media type, such as "image/png". An image with a `blob:` address needs it to be shown. */
      mediaType?: string;
      /** The address that opens the file. Only an image with a `data:` or `blob:` address is shown in place. */
      href?: string;
      /** A later file with this ID in the same reply takes its place. */
      id?: string;
    }
  | {
      /** A tool that the model uses, and what became of it. */
      type: "tool";
      /** Later parts with this ID report on the tool. Without one, the next part with its name does, once it has ended. */
      id?: string;
      /** What the reader knows the tool by. */
      name: string;
      /** What the tool is doing, or how it ended. A tool that still runs when the reply ends takes over its outcome. */
      status: "pending" | "success" | "failed" | "stopped" | "denied";
      /** A few words on what it does or found. The reader opens them once the tool has succeeded. */
      detail?: string;
      /** What the tool received, for `renderPart`. By default the reader sees it only for a tool that needed approval. */
      input?: unknown;
      /** What the tool returned, for `renderPart`. It is not shown by default. */
      output?: unknown;
      /** The approval that the reader was asked for. A tool keeps it, and its approved `input`, when it settles. */
      approvalId?: string;
    }
  | {
      /** A tool that asks the reader before it runs. */
      type: "tool";
      /** Later parts with this ID report on the tool. */
      id: string;
      /** What the reader knows the tool by. */
      name: string;
      /** Ends the reply with a question to the reader, who sees the whole `input` and approves or denies it. */
      status: "awaiting";
      /** Names this operation for good. Use it to run an approved action once, however often it is sent. */
      approvalId: string;
      /** A few words on what it would do, above the `input`. */
      detail?: string;
      /** What the tool would receive. The reader sees all of it. */
      input?: unknown;
      /** What the tool returned, for `renderPart`. It is not shown by default. */
      output?: unknown;
    }
  | {
      /** Data of the application, such as "data-chart". It is shown only if `renderPart` draws it. */
      type: `data-${string}`;
      /** What `renderPart` needs to draw it. */
      data: unknown;
      /** A later part with this type and ID in the same reply takes its place. */
      id?: string;
    };
/** A file by name, with the address that opens it. The application stores the file itself. */
export type FilePart = Extract<ChatPart, { type: "file" }>;
/** A file that goes with a question. The ID tells files with the same name apart. */
export interface ChatAttachment extends FilePart {
  /** Unique among the files of the question. */
  id: string;
}

const identity = ["id", "name", "href", "mediaType"] as const;
export function sameFiles(a: readonly FilePart[] = [], b: readonly FilePart[] = []) {
  return a.length === b.length && a.every((file, i) => identity.every((key) => file[key] === b[i]?.[key]));
}

function replaces(value: ChatPart, earlier: ChatPart) {
  const id = "id" in value && value.id;
  if (id) return earlier.type === value.type && "id" in earlier && earlier.id === id;
  return (
    value.type === "tool" &&
    earlier.type === "tool" &&
    !earlier.id &&
    earlier.name === value.name &&
    earlier.status === "pending" &&
    value.status !== "pending"
  );
}
/** A tool that the reader decided on keeps the record of that, whatever is reported about it later. */
function keepApproval(value: ChatPart, earlier: ChatPart): ChatPart {
  if (value.type !== "tool" || earlier.type !== "tool" || !earlier.approvalId) return value;
  if (value.status === "awaiting" || earlier.status === "awaiting") return value;
  const { approvalId, input } = earlier;
  return { ...value, approvalId, ...(input === undefined ? {} : { input }) };
}
/** Put a part in the place of the one that it reports on. The result is undefined if there is none, or no single one. */
export function replace(parts: readonly ChatPart[], value: ChatPart): ChatPart[] | undefined {
  const [match, ...others] = parts.filter((part) => replaces(value, part));
  if (!match || others.length) return undefined;
  return parts.map((part) => (part === match ? keepApproval(value, part) : part));
}
/** Add what a stream yields. Strings and reasoning continue the last part, and an ID replaces its earlier part. */
export function append(parts: readonly ChatPart[], value: string | ChatPart): ChatPart[] {
  const last = parts.at(-1);
  if (typeof value === "string") {
    if (last?.type === "text") return [...parts.slice(0, -1), { type: "text", text: last.text + value }];
    return [...parts, { type: "text", text: value }];
  }
  if (value.type === "reasoning" && last?.type === "reasoning")
    return [...parts.slice(0, -1), { type: "reasoning", text: last.text + value.text }];
  return replace(parts, value) ?? [...parts, value];
}

/**
 * Rank a reply: 0 is blank or only reasoning, 1 has only tool activity or application data, 2 has text, code, a citation
 * or a file.
 */
export function rank(parts: readonly ChatPart[]) {
  return Math.max(
    0,
    ...parts.map((part) => {
      if (part.type === "text") return part.text.trim() ? 2 : 0;
      if (part.type === "code") return part.source.trim() ? 2 : 0;
      if (part.type === "reasoning") return 0;
      return part.type === "citation" || part.type === "file" ? 2 : 1;
    }),
  );
}

/** What a reader copies from a reply, with a blank line between its parts. */
export function textAndCode(parts: readonly ChatPart[]) {
  const pieces = parts.flatMap((part) => (part.type === "text" ? part.text : part.type === "code" ? part.source : []));
  return pieces
    .map((piece) => piece.replace(/^\s*\n|\s+$/g, ""))
    .filter(Boolean)
    .join("\n\n");
}
interface Asked {
  prompt: string;
  attachments?: ChatAttachment[];
}
/** The prompt and files that a question was asked with. */
export function submitted(id: string, parts: readonly ChatPart[]): Asked {
  const prompt = parts.flatMap((part) => (part.type === "text" ? part.text : [])).join("\n\n");
  // The application can supply a history whose files have no ID.
  const attachments = parts.flatMap((part, i) =>
    part.type === "file" ? { ...part, id: part.id ?? `${id}-${i}` } : [],
  );
  return { prompt, ...(attachments.length ? { attachments } : {}) };
}
