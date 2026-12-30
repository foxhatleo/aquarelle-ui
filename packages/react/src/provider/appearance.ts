import type { Scheme } from "@aquarelle-ui/tokens";

export type Appearance = Scheme | "system";
export const storageKey = "aquarelle-appearance";
export function toScheme(choice: Appearance) {
  return choice === "system" ? "auto" : choice;
}
