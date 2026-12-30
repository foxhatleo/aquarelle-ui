export type DiffKind = "context" | "addition" | "deletion" | "hunk" | "header" | "note";
export interface DiffLine {
  text: string;
  kind: DiffKind;
}

const signs: Readonly<Record<string, DiffKind>> = { "+": "addition", "-": "deletion", " ": "context" };
const range = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;
// Also matches the longer markers of a merge diff.
const anyHunk = /^(@@+) (?:-\d+(?:,\d+)? )+\+\d+(?:,\d+)? \1/m;

/**
 * Classify each line of a unified diff. A removed "-- comment" is written "--- comment", just like a file header, so
 * the line counts of the hunk decide which one it is. Text is kept exactly, including line endings.
 */
export function parseDiff(source: string): DiffLine[] {
  const lines = source.split(/(?<=\n)/);
  const hunks = anyHunk.test(source);
  // Lines still expected on each side of the open hunk.
  let before = 0;
  let after = 0;
  let header: "none" | "git" | "pair" = "none";
  function classify(text: string, next = "", afterNext = ""): DiffKind {
    if (text.startsWith("\\ ")) return "note";
    const pair = text.startsWith("--- ") && next.startsWith("+++ ");
    // A hunk marker cannot follow this pair while the hunk still expects lines. Its counts are too large, so the pair
    // names the next file.
    if (pair && range.test(afterNext) && (before !== 1 || after !== 1)) before = after = 0;
    if (before > 0 || after > 0) {
      // Some tools strip the leading space of an empty context line.
      const kind = signs[text.trimEnd() ? text.charAt(0) : " "];
      if (kind) {
        if (kind !== "addition") before--;
        if (kind !== "deletion") after--;
        return kind;
      }
      // Edited patches may promise more lines than they hold.
      before = after = 0;
    }
    if (hunks && text.startsWith("@@")) {
      const counts = range.exec(text);
      if (counts) {
        before = Number(counts[2] ?? 1);
        after = Number(counts[4] ?? 1);
      }
      header = "none";
      return "hunk";
    }
    if (header === "pair") {
      header = "none";
      return "header";
    }
    // The source may stop inside the pair that follows Git's own lines, for example while it still grows.
    const partial = header === "git" && text.startsWith("--- ") && "+++ ".startsWith(next);
    if (pair || partial) {
      header = "pair";
      return "header";
    }
    if (text.startsWith("diff --git ")) header = "git";
    // Git's own lines never start with a sign or "@", so such a line begins the changes.
    if (header === "git" && /^[^-+ @]/.test(text)) return "header";
    header = "none";
    return signs[text.charAt(0)] ?? "context";
  }
  return lines.map((text, index) => ({ text, kind: classify(text, lines[index + 1], lines[index + 2]) }));
}

/** The place of a diff line in the old and the new file. A line that one of them lacks has no number there. */
export interface DiffPlace {
  before?: number | undefined;
  after?: number | undefined;
}
/** Hunk headers set the line numbers. A fragment without any counts both files from `start`. */
export function numberDiff(lines: readonly DiffLine[], start = 1): DiffPlace[] {
  const hunks = lines.some(({ kind }) => kind === "hunk");
  let next: { before: number; after: number } | undefined = hunks ? undefined : { before: start, after: start };
  return lines.map(({ text, kind }) => {
    if (kind === "hunk") {
      const places = range.exec(text);
      next = places ? { before: Number(places[1]), after: Number(places[3]) } : undefined;
    }
    // Another file begins, so its next hunk decides.
    if (kind === "header" && hunks) next = undefined;
    if (!next || !["context", "addition", "deletion"].includes(kind)) return {};
    return {
      before: kind === "addition" ? undefined : next.before++,
      after: kind === "deletion" ? undefined : next.after++,
    };
  });
}
