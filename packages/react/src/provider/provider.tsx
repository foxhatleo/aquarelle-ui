"use client";

import { DirectionProvider, useDirection, MantineProvider, useMantineColorScheme } from "@mantine/core";
import { useIsomorphicEffect, useMediaQuery } from "@mantine/hooks";
import { getNonce, setNonce } from "get-nonce";
import { useInsertionEffect, useState, createContext, useCallback, use, useMemo, useRef, type ReactNode } from "react";

import { useHydrated } from "../state/hydration.js";
import type { Ownership } from "../state/model.js";
import { createDesign, type DesignOptions } from "../theme/create-theme.js";
import { type Appearance, toScheme } from "./appearance.js";
import { defaultLocale, Localization } from "./localization.js";
import { createManager, type AppearanceState } from "./manager.js";
import { DocumentOwner } from "./owner.js";
import { PrintColors } from "./print.js";

const InitialAppearance = createContext<AppearanceState>({ initial: "system", value: undefined, change: undefined });

export type AquarelleProviderProps = DesignOptions & {
  /** The application. Everything in it takes its colors, type and labels from here. */
  children: ReactNode;
  /** The current appearance when the application owns it. Pair it with `onAppearanceChange`. */
  appearance?: Appearance;
  /**
   * The appearance until the reader chooses one. The choice is saved in the browser and wins on the next visit.
   * @default "system"
   */
  defaultAppearance?: Appearance;
  /** Receives every requested change. A reset asks a controlled owner for "system". */
  onAppearanceChange?: (next: Appearance) => void;
  /**
   * The reading direction of the document. Without it the provider follows the `dir` of the html element.
   * @default document.documentElement.dir
   */
  direction?: "ltr" | "rtl";
  /**
   * The language of sorting and of upper and lower case, as a tag such as "sv" or "pt-BR". Set `lang` on the document too.
   * @default "en"
   */
  locale?: string;
  /** The nonce of the document's content security policy, for the style elements added in the browser. */
  nonce?: string;
} & Ownership<Appearance, "appearance", "defaultAppearance">;

declare const process: { env: { NODE_ENV?: string } };
let warned = false;
function warnUnheard() {
  if (warned || process.env.NODE_ENV === "production") return;
  warned = true;
  console.error(
    "AquarelleProvider: `appearance` is controlled, so this change needs `onAppearanceChange`. " +
      "Use `defaultAppearance` to let the provider keep the choice.",
  );
}

function DirectionSync({ direction }: { direction: "ltr" | "rtl" }) {
  const { setDirection } = useDirection();
  useIsomorphicEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("dir");
    setDirection(direction);
    return () => {
      if (root.getAttribute("dir") !== direction) return;
      if (previous === null) root.removeAttribute("dir");
      else root.setAttribute("dir", previous);
    };
  }, [direction, setDirection]);
  return null;
}
export function AquarelleProvider({
  children,
  appearance,
  defaultAppearance = "system",
  onAppearanceChange,
  direction,
  locale = defaultLocale,
  nonce: initialNonce,
  accent,
  colors,
  extendTheme,
  fonts,
  labels,
  radius,
}: AquarelleProviderProps) {
  // A client navigation can supply fresh server props while the original document policy stays in force.
  const [nonce] = useState(initialNonce);
  const getStyleNonce = useCallback(() => nonce ?? "", [nonce]);
  // The scroll lock used by dialogs injects its own style element outside Mantine's resolver.
  // Set its nonce only in the browser, before layout effects, and restore it on unmount.
  useInsertionEffect(() => {
    if (!nonce) return;
    const original = getNonce();
    setNonce(nonce);
    return () => {
      if (getNonce() === nonce) setNonce(original ?? "");
    };
  }, [nonce]);
  // Each provider owns the storage subscription, including when multiple roots render on the server.
  const dark = useMediaQuery("(prefers-color-scheme: dark)", undefined, { getInitialValueInEffect: false });
  const forced = appearance === "system" ? (dark ? "dark" : "light") : appearance;
  const state = useMemo(
    () => ({ initial: defaultAppearance, value: appearance, change: onAppearanceChange }),
    [defaultAppearance, appearance, onAppearanceChange],
  );
  const [manager] = useState(() => createManager(state));
  useInsertionEffect(() => manager.follow(state), [manager, state]);
  const design = useMemo(
    () =>
      createDesign({
        ...(accent && { accent }),
        ...(colors && { colors }),
        ...(extendTheme && { extendTheme }),
        ...(fonts && { fonts }),
        ...(labels && { labels }),
        ...(radius && { radius }),
      }),
    [accent, colors, extendTheme, fonts, labels, radius],
  );
  const localization = useMemo(() => ({ labels, locale }), [labels, locale]);
  return (
    <DirectionProvider initialDirection={direction ?? "ltr"} detectDirection={!direction}>
      {direction && <DirectionSync direction={direction} />}
      <MantineProvider
        {...design}
        colorSchemeManager={manager}
        defaultColorScheme={toScheme(defaultAppearance)}
        {...(forced ? { forceColorScheme: forced } : {})}
        {...(nonce ? { getStyleNonce } : {})}
      >
        <DocumentOwner />
        <PrintColors resolver={design.cssVariablesResolver} nonce={nonce} />
        <InitialAppearance value={state}>
          <Localization value={localization}>{children}</Localization>
        </InitialAppearance>
      </MantineProvider>
    </DirectionProvider>
  );
}

export function useAquarelle() {
  const { colorScheme, setColorScheme, clearColorScheme } = useMantineColorScheme();
  // A persisted choice may differ from the server markup on the first render.
  const { initial, value, change } = use(InitialAppearance);
  const hydrated = useHydrated();
  const appearance: Appearance = value ?? (hydrated ? (colorScheme === "auto" ? "system" : colorScheme) : initial);
  // Mantine's setters are new in every render. An effect that depends on ours must not run again for that, because each
  // call also saves the choice and stops all transitions for a moment.
  const request = (next: Appearance, apply: () => void) => {
    if (value === undefined) apply();
    else if (!change) warnUnheard();
    change?.(next);
  };
  const actions = {
    set: (next: Appearance) => request(next, () => setColorScheme(toScheme(next))),
    reset: () => request(initial, clearColorScheme),
  };
  const latest = useRef(actions);
  useInsertionEffect(() => {
    latest.current = actions;
  });
  return {
    /** What the reader or the application chose. "system" follows the device. */
    appearance,
    /**
     * Choose an appearance and save it in the browser. An application that owns the appearance only hears about it
     * through `onAppearanceChange`.
     */
    setAppearance: useCallback((next: Appearance) => latest.current.set(next), []),
    /** Forget the saved choice and return to `defaultAppearance`. An owner is asked for "system". */
    resetAppearance: useCallback(() => latest.current.reset(), []),
  };
}
