"use client";
import type { ComponentType, Context } from "react";
import { use } from "react";

import { withStatics } from "./statics.js";

interface Sized {
  size?: string | number | undefined;
  __vars?: object;
}
/** Mantine gives an empty box the color of a line in dark, also a disabled one. Give it the edge of a control. */
export const boxEdge = {
  "--mantine-color-dark-4": "var(--aq-border-control)",
  "--mantine-color-disabled-border": "var(--aq-border-control)",
};
/**
 * Let a choice take the size of its group. Mantine passes that size to the words only, and the default size of the theme
 * would come before it.
 */
export function withGroupSize<C extends object, G extends Sized>(base: C, group: Context<G | null>, vars = {}): C {
  const Base = base as ComponentType<Sized>;
  function Choice(props: Sized) {
    const size = props.size ?? use(group)?.size;
    return <Base {...props} __vars={vars} {...(size !== undefined && { size })} />;
  }
  return withStatics<Sized, C>(Choice, base) as unknown as C;
}
