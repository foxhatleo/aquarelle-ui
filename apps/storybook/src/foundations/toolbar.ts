import { useMediaQuery } from "@aquarelle-ui/react";
import { accents, defaultAccent } from "@aquarelle-ui/tokens";
import { use, useState } from "react";

import { Settings } from "../catalog/settings";
import { resolveScheme } from "../catalog/theme";

/** The accent and scheme that the page shows now. */
export function useToolbar() {
  const { accent, appearance } = use(Settings);
  // Render again when the operating system changes its scheme.
  useMediaQuery("(prefers-color-scheme: dark)");
  return { accent: accents.find((name) => name === accent) ?? defaultAccent, scheme: resolveScheme(appearance) };
}

/** Follow a value from the toolbar until the reader picks another one here. The next change in the toolbar wins again. */
export function useChoice<T>(current: T) {
  const [choice, choose] = useState({ current, value: current });
  if (choice.current === current) return [choice.value, (value: T) => choose({ current, value })] as const;
  choose({ current, value: current });
  return [current, (value: T) => choose({ current, value })] as const;
}
