import type { Grammar, State } from "./grammar.js";
import { grammars, languageOf, type Language } from "./languages.js";
import { joinLines, linesOf, type CodeToken } from "./tokens.js";

/**
 * Longer code stays plain. Its colors would take thousands of elements, which slows down the page long after they are
 * found. This is about 1,200 lines.
 */
export const longestSource = 50_000;
/** How long one step may take, in milliseconds. The page can answer a key or a press between two steps. */
export const step = 8;
/** How long to wait before a failed download is tried again, in milliseconds. */
const retryAfter = 10_000;

/** The language to color a source in, or undefined when it stays plain. */
export const highlightable = (source: string, label: unknown) =>
  source && source.length <= longestSource ? languageOf(label) : undefined;

let reported = false;
/** The code stays readable, so say it once and not for every block. */
export function report(error: unknown) {
  if (reported) return;
  reported = true;
  console.error("CodeBlock: the colors of the code are missing, because they failed to load or to read it.", error);
}

const ready = new Map<Language, Grammar>();
const pending = new Map<Language, Promise<Grammar | undefined>>();
const failed = new Map<Language, number>();
export const loaded = (language: Language | undefined) => language && ready.get(language);

/** Load the library and one language. The result is undefined when either is out of reach. */
export function load(language: Language): Promise<Grammar | undefined> {
  const known = pending.get(language);
  if (known) return known;
  if (Date.now() - (failed.get(language) ?? -Infinity) < retryAfter) return Promise.resolve(undefined);
  const task = Promise.all([import("./grammar.js"), grammars[language]()])
    .then(([{ createGrammar }, module]) => {
      const grammar = createGrammar(module.default);
      ready.set(language, grammar);
      return grammar;
    })
    .catch((error: unknown) => {
      pending.delete(language);
      failed.set(language, Date.now());
      report(error);
      return undefined;
    });
  pending.set(language, task);
  return task;
}

export interface Painted {
  /** The tokens of each line that has been read, from the first one on. */
  tokens: readonly (readonly CodeToken[])[];
  /** Whether no line is left. */
  done: boolean;
}

/** Colors one source as it changes. A line depends only on those above it, so the first equal lines stay as they are. */
export function createPainter(grammar: Grammar) {
  let lines: string[] = [];
  let tokens: CodeToken[][] = [];
  let states: State[] = [];
  let stuck = false;
  return {
    grammar,
    /** Work for some milliseconds. After an error the lines that are left stay plain. */
    paint(source: readonly string[], budget: number): Painted {
      const deadline = performance.now() + budget;
      let kept = 0;
      while (kept < lines.length && kept < source.length && lines[kept] === source[kept]) kept++;
      lines = lines.slice(0, kept);
      tokens = tokens.slice(0, kept);
      states = states.slice(0, kept);
      try {
        for (const line of stuck ? [] : source.slice(kept)) {
          const result = performance.now() < deadline ? grammar.read(line, states.at(-1), deadline) : undefined;
          if (!result) return { tokens, done: false };
          lines.push(line);
          tokens.push(result.tokens);
          states.push(result.after);
        }
      } catch (error) {
        stuck = true;
        report(error);
      }
      return { tokens, done: true };
    },
  };
}
export type Painter = ReturnType<typeof createPainter>;

/** Paint in steps, with room for the page before each. The result is undefined once it is stopped. */
export async function paintInSteps(painter: Painter, lines: readonly string[], stopped = () => false) {
  while (true) {
    await new Promise((next) => setTimeout(next));
    if (stopped()) return undefined;
    const painted = painter.paint(lines, step);
    if (painted.done) return painted;
  }
}

/**
 * The tokens of a source, for the `tokens` of a CodeBlock. Call it on a server or in a build, so that the first paint
 * has its colors and the browser loads no highlighter. It knows the same languages as the component. Code in any other
 * language, or longer than 50,000 characters, comes back as one plain token.
 */
export async function highlightCode(source: string, language: string | undefined): Promise<CodeToken[]> {
  const known = highlightable(source, language);
  const grammar = known && (await load(known));
  if (!grammar) return [{ text: source }];
  const lines = linesOf(source);
  const painted = await paintInSteps(createPainter(grammar), lines);
  return joinLines(
    source,
    lines.map((text, i) => painted?.tokens[i] ?? [{ text }]),
  );
}
