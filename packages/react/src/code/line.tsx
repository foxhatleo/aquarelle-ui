import { memo } from "react";

import type { CodeToken } from "./tokens.js";

interface LineProps {
  text: string;
  /** Pieces of the text. Without them it is plain. */
  tokens: readonly CodeToken[] | undefined;
  number: string | undefined;
  change: "addition" | "deletion" | undefined;
  marked: boolean;
  /** Whether a line break follows. */
  broken: boolean;
}
/** One line of code. A long source that grows or gets its colors renders only the lines that change. */
export const Line = memo(function Line({ text, tokens = [{ text }], number, change, marked, broken }: LineProps) {
  return (
    <span className="aq-line" data-change={change} data-highlight={marked || undefined}>
      {number !== undefined && (
        <span aria-hidden className="aq-ln">
          {number}
        </span>
      )}
      <span>
        {tokens.map((token, i) => (
          <span data-syntax={token.tone ?? "plain"} key={i}>
            {token.text}
          </span>
        ))}
        {broken && "\n"}
      </span>
    </span>
  );
});
