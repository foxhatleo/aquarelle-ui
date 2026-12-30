import type { CSSProperties, ReactNode } from "react";

import { rootProps, splitNames, type RootProps } from "../state/root.js";
import type { Tone } from "../theme/tones.js";
import { ToneIcon } from "./tone-icon.js";

export interface StatusIndicatorProps extends RootProps {
  /** What the status means. It decides the mark and the color. */
  tone: Tone;
  /** The status in words. Assistive technology reads these and skips the mark. */
  children: ReactNode;
}
// Here rather than in the stylesheet, which every page loads and which would need a rule for each tone.
const colors = (tone: Tone) =>
  ({
    "--aq-status-text": `var(--aq-${tone})`,
    "--aq-status-bg": `var(--aq-${tone}-bg)`,
    "--aq-status-border": `var(--aq-${tone}-border)`,
  }) as CSSProperties;
/** As high as the first line of the words, and level with it when they wrap. */
const mark = { flex: "none", blockSize: "1lh" };
/** Let a word longer than the whole status break instead of leaving its box. */
const words = { minInlineSize: 0 };
// Status text remains visible and translatable. The host decides when to announce changes. A given name needs a role,
// and a group keeps the text readable beside it.
export function StatusIndicator({ tone, children, ...rest }: StatusIndicatorProps) {
  const [names, root] = splitNames(rest);
  return (
    <span
      {...rootProps("aq-status", root)}
      {...(Object.keys(names).length ? { role: "group", ...names } : {})}
      data-tone={tone}
      style={{ ...colors(tone), ...root.style }}
    >
      <ToneIcon tone={tone} style={mark} />
      <span style={words}>{children}</span>
    </span>
  );
}
