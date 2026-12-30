import { createJavaScriptRegexEngine } from "@shikijs/engine-javascript";
import { codeToTokensBase, createShikiPrimitive, getLastGrammarState } from "@shikijs/primitive";

import { theme, toneOf } from "./scopes.js";
import type { CodeToken } from "./tokens.js";

// This module holds the library, so only `import()` may load it. Its exports leave out the types of the library, which
// applications would otherwise have to compile.

/** Where a language stands at the end of a line, for example inside a comment. Only its grammar can read it. */
export type State = object | undefined;
export interface Grammar {
  /** Color one line without its break. The result is undefined when the time was up first. Then try the line again. */
  read: (line: string, before: State, deadline: number) => { tokens: CodeToken[]; after: State } | undefined;
}
type Languages = Extract<NonNullable<Parameters<typeof createShikiPrimitive>[0]["langs"]>[number], readonly unknown[]>;
type Reached = ReturnType<typeof getLastGrammarState>;

// A grammar has hundreds of patterns, and a language needs many of them for its first line. Translating them takes up to
// half a second, so stop between two of them. The finished ones stay here for the next try and for other languages.
const patterns = new Map<string, RegExp | Error>();
const pause = new Error("The time is up.");
let until = Infinity;
let translated = 0;
const regexes = createJavaScriptRegexEngine({ cache: patterns });
const engine: typeof regexes = {
  createString: (text) => regexes.createString(text),
  createScanner(sources) {
    for (const source of sources) {
      if (typeof source !== "string" || patterns.has(source)) continue;
      // Translate at least one each time. Otherwise a slow device would begin the same line for ever.
      if (translated > 0 && performance.now() > until) throw pause;
      translated++;
      regexes.createScanner([source]);
    }
    return regexes.createScanner(sources);
  },
};

/** Longer lines are rarely written by hand, and one of them could hold up the page. */
const longest = 2000;

/** Join neighbors of one tone. A keyword without letters is a sign, such as "!" beside "not". */
function merge(pieces: readonly { content: string; color?: string | undefined }[]) {
  const tokens: CodeToken[] = [];
  let last: CodeToken | undefined;
  for (const { content: text, color } of pieces) {
    const found = toneOf(color);
    const tone = found === "keyword" && !/\p{L}/u.test(text) ? "plain" : found;
    if (last && (last.tone ?? "plain") === tone) last.text += text;
    else tokens.push((last = tone === "plain" ? { text } : { text, tone }));
  }
  return tokens;
}

/** Each language gets an instance of its own, so what it colors never depends on which others are loaded. */
export function createGrammar(module: readonly object[]): Grammar {
  const langs = module as Languages;
  // The ones that it embeds come first.
  const lang = langs.at(-1)!.name;
  const shiki = createShikiPrimitive({ engine, langs, themes: [theme], warnings: false });
  // The library would leave the rest of a line plain after half a second, which a busy device can take for any line.
  const options = { lang, theme: theme.name, tokenizeMaxLineLength: longest, tokenizeTimeLimit: 0 };
  return {
    read(line, before, deadline) {
      // Files from Windows end their lines with one more character, which no grammar expects.
      const text = line.endsWith("\r") ? line.slice(0, -1) : line;
      until = deadline;
      translated = 0;
      try {
        const colored = codeToTokensBase(shiki, text, { ...options, grammarState: before as Reached });
        const tokens = merge([...colored.flat(), { content: line.slice(text.length) }]).filter((token) => token.text);
        // A piece that the library lost or changed must never reach the page.
        const exact = tokens.map((token) => token.text).join("") === line;
        return { tokens: exact ? tokens : [{ text: line }], after: getLastGrammarState(shiki, colored) ?? before };
      } catch (error) {
        if (error === pause) return undefined;
        throw error;
      } finally {
        until = Infinity;
      }
    },
  };
}
