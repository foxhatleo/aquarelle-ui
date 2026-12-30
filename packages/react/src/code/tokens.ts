export interface CodeToken {
  /** A piece of the source, kept exactly. */
  text: string;
  /**
   * What the piece is, which decides its color. A `property` is a key, an attribute or the name of a CSS property. A
   * `number` can also be a fixed value such as `true`. Additions and deletions belong to changes.
   * @default "plain"
   */
  tone?:
    | "keyword"
    | "string"
    | "comment"
    | "number"
    | "function"
    | "property"
    | "type"
    | "tag"
    | "plain"
    | "addition"
    | "deletion";
}

/** The lines of a source without their line breaks. A final break ends the last line and starts no other one. */
export function linesOf(source: string): string[] {
  return source.split("\n").slice(0, source.endsWith("\n") ? -1 : undefined);
}

/** The tokens of each line, or nothing when together they are not the source. */
export function tokenLines(source: string, tokens: readonly CodeToken[]): CodeToken[][] | undefined {
  if (tokens.map((token) => token.text).join("") !== source) return undefined;
  const lines: CodeToken[][] = [[]];
  for (const token of tokens)
    for (const [index, text] of token.text.split("\n").entries()) {
      if (index) lines.push([]);
      lines.at(-1)!.push({ ...token, text });
    }
  return lines;
}

/** The reverse of `tokenLines`. Neighbors of one tone become one token, which keeps a page from a server small. */
export function joinLines(source: string, lines: readonly (readonly CodeToken[])[]): CodeToken[] {
  const joined: CodeToken[] = [];
  const add = (token: CodeToken) => {
    const last = joined.at(-1);
    if (last && last.tone === token.tone) last.text += token.text;
    else joined.push({ ...token });
  };
  for (const [index, tokens] of lines.entries()) {
    tokens.forEach(add);
    if (index < lines.length - 1 || source.endsWith("\n")) add({ ...joined.at(-1), text: "\n" });
  }
  return joined;
}
