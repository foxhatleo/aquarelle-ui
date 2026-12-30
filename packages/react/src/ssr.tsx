import { type Appearance, storageKey } from "./provider/appearance.js";
import type { Ownership } from "./state/model.js";

/** Pass the provider's own `appearance` or `defaultAppearance`, so the first paint matches it. */
type InitialAppearance = {
  /** The current appearance when the application owns it. A saved choice is ignored. */
  appearance?: Appearance;
  /**
   * The appearance until the reader chooses one.
   * @default "system"
   */
  defaultAppearance?: Appearance;
} & Ownership<Appearance, "appearance", "defaultAppearance">;

// Plain document props must be readable in a server module, outside the React client boundary.
export function getDocumentProps({
  appearance,
  defaultAppearance = "system",
  direction = "ltr",
}: InitialAppearance & {
  /**
   * The reading direction of the document.
   * @default "ltr"
   */
  direction?: "ltr" | "rtl";
} = {}) {
  return {
    /** The saved choice can change these attributes before React takes over, which is no mistake. */
    suppressHydrationWarning: true,
    /** The reading direction. */
    dir: direction,
    /** The scheme until a script or the provider knows the choice of the reader and of the device. */
    "data-mantine-color-scheme": (appearance ?? defaultAppearance) === "dark" ? "dark" : "light",
  } as const;
}

/**
 * The text of an inline script that sets the scheme before the first paint, for an HTML file without a server. Blocked
 * storage counts as no saved choice.
 */
export function appearanceScript({ appearance, defaultAppearance = "system" }: InitialAppearance = {}) {
  const choice = appearance ?? defaultAppearance;
  // The value can come from a cookie or an account. Only known words may reach the script.
  const initial = choice === "light" || choice === "dark" ? choice : "auto";
  const saved = appearance
    ? ""
    : `try{const s=window.localStorage.getItem("${storageKey}");if(/^(light|dark|auto)$/.test(s))c=s}catch{}`;
  return (
    `(()=>{let c="${initial}";${saved}` +
    'if(c==="auto")c=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";' +
    'document.documentElement.setAttribute("data-mantine-color-scheme",c)})()'
  );
}

/** The same script as an element for the head of a server-rendered document. */
export function AppearanceScript({
  nonce,
  ...choice
}: InitialAppearance & {
  /** The nonce of the document's content security policy. */
  nonce?: string;
}) {
  return <script data-mantine-script="" nonce={nonce} dangerouslySetInnerHTML={{ __html: appearanceScript(choice) }} />;
}

export { queryRows, initialQuery } from "./data/query.js";
export { highlightCode } from "./code/highlight.js";
