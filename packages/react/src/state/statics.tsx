import type { FC, ReactNode } from "react";

import type { Members } from "../components/props.js";

/** A wrapper with its base component's members, plus presets that keep the wrapper's own props. */
export type WithStatics<P, Base, Parts = unknown> = ((props: P) => ReactNode) & Members<Base, P, keyof Parts> & Parts;

// Mantine binds withProps to its own component, so a copied one would skip the wrapper.
export function withStatics<P extends object, Base extends { displayName?: string | undefined }, Parts = unknown>(
  Component: (props: P) => ReactNode,
  base: Base,
  parts?: Parts,
): WithStatics<P, Base, Parts> {
  function withProps(fixed: Partial<P>): FC<P> {
    const Preset = (props: P) => <Component {...fixed} {...props} />;
    return Object.assign(Preset, {
      displayName: `WithProps(${base.displayName})`,
      ...("extend" in base ? { extend: base.extend } : {}),
    });
  }
  return Object.assign(Component, base, parts, { withProps }) as WithStatics<P, Base, Parts>;
}
