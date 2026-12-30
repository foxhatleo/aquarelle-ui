import { posix } from "node:path";

const blank = (text) => text.replace(/[^\n]/g, " ");
// The samples in a document can show Markdown and links of their own.
const withoutFences = (text) => text.replace(/^([ \t]*)(`{3,}|~{3,}).*\n[^]*?^[ \t]*\2[`~]*[ \t]*$/gm, blank);
// A sample inside a line ends before the next paragraph, list item, heading or table row. An escaped or unpaired
// backtick matches by itself and stays, so that it cannot begin a sample and hide the links after it.
const samples = /\\.|(`+)(?!`)(?:(?!\n[ \t]*(?:\n|\||(?:[-*+]|#{1,6}|\d+[.)])[ \t]))[^])*?(?<!`)\1(?!`)|`+/g;
const withoutCode = (text) => withoutFences(text).replace(samples, (match, ticks) => (ticks ? blank(match) : match));

// The address of an inline link or image, which may hold pairs of parentheses, and that of a reference.
const inline = /\]\(\s*(<[^>\n]*>|(?:[^\s()]|\([^\s()]*\))+)(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/g;
const reference = /^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]*(\S+)/gm;

// Underscores around words are emphasis. Those inside a word or a sample belong to the name.
const emphasis = /(`+).*?\1|(?<![\p{L}\p{N}_\\])(_+)(?=\S)(.*?\S)\2(?![\p{L}\p{N}_])/gu;
const withoutEmphasis = (text) =>
  text.replace(emphasis, (match, ticks, mark, words) => (ticks ? match : withoutEmphasis(words)));

function decoded(address) {
  try {
    return decodeURIComponent(address);
  } catch {
    return undefined;
  }
}

/** The IDs that GitHub gives the headings of a document. */
function anchorsOf(text) {
  const seen = new Map();
  return new Set(
    [...withoutFences(text).matchAll(/^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/gm)].map(([, heading]) => {
      const words = withoutEmphasis(heading.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")).toLowerCase();
      const id = words.replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
      const count = seen.get(id) ?? 0;
      seen.set(id, count + 1);
      return count ? `${id}-${count}` : id;
    }),
  );
}

/**
 * Report the relative links in `documents`, which maps paths to Markdown, that lead to no file or folder of `files` or
 * to no heading. Paths start at the root of the repository and compare exactly, also where the disk ignores case.
 */
export function brokenLinks(documents, files) {
  const known = new Set(files.flatMap((file) => file.split("/").map((_, i, parts) => parts.slice(0, i + 1).join("/"))));
  known.add(".");
  return Object.entries(documents).flatMap(([file, text]) => {
    const code = withoutCode(text);
    const links = [inline, reference].flatMap((form) => [...code.matchAll(form)]);
    return links.flatMap(({ 0: match, 1: address, index }) => {
      const link = address.replace(/^<|>$/g, "");
      if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(link)) return [];
      const line = code.slice(0, index + match.indexOf(address)).split("\n").length;
      const problem = `${file}:${line} ${link}`;
      const parts = link.split("#").map(decoded);
      if (parts.includes(undefined)) return [problem];
      const [path, anchor] = parts;
      const folder = path.startsWith("/") ? "." : posix.dirname(file);
      const target = path ? posix.join(folder, path).replace(/(.)\/$/, "$1") : file;
      const found =
        known.has(target) && (!anchor || !(target in documents) || anchorsOf(documents[target]).has(anchor));
      return found ? [] : [problem];
    });
  });
}
