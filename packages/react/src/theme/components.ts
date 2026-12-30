import type { MantineTheme } from "@mantine/core";

import { actions } from "./actions.js";
import { choices } from "./choices.js";
import { display } from "./display.js";
import { fields } from "./fields.js";
import { layout } from "./layout.js";
import { navigation } from "./navigation.js";
import { overlays } from "./overlays.js";
import { pickers } from "./pickers.js";
import type { Labels } from "./shared.js";
import { text } from "./text.js";

export type { Labels };

// Each group type-checks its overrides without importing unused component implementations.
export function components(labels: Labels = {}): MantineTheme["components"] {
  return {
    ...text(),
    ...layout(),
    ...actions(labels),
    ...fields(labels),
    ...pickers(labels),
    ...choices(),
    ...navigation(labels),
    ...overlays(labels),
    ...display(labels),
  };
}
