import type { Accent } from "@aquarelle-ui/tokens";
import type {
  DataAttributes,
  ExtendComponent,
  FactoryPayload,
  InputVariant,
  MantineStyleProps,
  MantineThemeComponent,
  PolymorphicComponentProps,
  StyleProp,
  ThemeExtend,
} from "@mantine/core";
import type { ComponentProps, ElementType, FC, ReactElement, ReactNode, RefAttributes } from "react";

import type { grounds, lines, words } from "../theme/names.js";
import type { Tone } from "../theme/tones.js";

// The props that an application can pass to a component of Mantine. This file has types only, so none of it is shipped.
// An application decides what a component does, how large it is and where it stands. The design decides how it looks.

/** How Mantine builds a component. */
type Internal = "styles" | "vars" | "unstyled" | "attributes" | "mod" | `__${string}`;
/** What only changes the look of a component, or of one of its parts. */
type Decoration =
  | "radius"
  | "shadow"
  | "gradient"
  | "autoContrast"
  | "striped"
  | "stripedColor"
  | "highlightOnHoverColor"
  | "animated"
  | "animate"
  | "blur"
  | "backgroundOpacity"
  | "withArrow"
  | `arrow${"Size" | "Offset" | "Radius" | "Position"}`
  | `${"icon" | "chevron" | "chevronIcon" | "thumb" | "scrollbar" | "scrollFade" | "line"}Size`
  | `${"icon" | "chevron" | "root" | "border"}Color`
  | `${"line" | "border"}Width`
  | "thickness"
  | "startAngle"
  | `transition${"Props" | "Duration" | "TimingFunction"}`
  | "labelTransitionProps"
  | "separatorMargin"
  | "contentPadding"
  | "dropdownPadding"
  | "childrenOffset"
  | "withItemsBorders"
  | "withThumbIndicator"
  | "loaders"
  | "allowedInitialsColors";
/** Attributes that HTML has left to CSS. A component with colors of its own lists their names instead. */
type Leftover = "color" | "bgcolor" | "border" | "cellPadding" | "cellSpacing" | "frame" | "rules" | "valign";
/** The style props that place a component, or hide it. The others belong to the building blocks. */
type Placement =
  | `m${"" | "x" | "y" | "t" | "b" | "s" | "e" | "l" | "r" | "is" | "ie"}`
  | `${"" | "mi" | "ma"}${"w" | "h"}`
  | "pos"
  | "top"
  | "right"
  | "bottom"
  | "left"
  | "inset"
  | "flex"
  | "display";
type Paint = "c" | "bg" | "bd";
type Removed = Internal | Decoration | Leftover;

/** Mantine also takes any string, for variants that a theme adds. */
type Variant<T> = T extends string ? (string extends T ? never : Exclude<T, "gradient">) : never;
type Unlisted<P> = P extends { variant?: infer V } ? ([Variant<V>] extends [never] ? "variant" : never) : never;
type Look = Exclude<keyof MantineStyleProps, Placement>;
/** Props that a component hands to one of its parts, such as `closeButtonProps`. */
type Handed<T> = T extends (...values: never[]) => unknown
  ? T
  : T extends object
    ? string extends keyof T
      ? // Mantine accepts any name for these, which all go to a button inside a field.
        Omit<ComponentProps<"button">, Leftover> & DataAttributes
      : Without<T, Look>
    : T;
type Without<P, Names> = {
  [K in keyof P as K extends Removed | Names | Unlisted<P> ? never : K]: K extends "variant"
    ? Variant<P[K]> | Extract<P[K], undefined>
    : K extends "classNames"
      ? // Mantine also takes a function of its theme.
        Exclude<P[K], (...values: never[]) => unknown>
      : K extends `${string}Props`
        ? Handed<P[K]>
        : P[K];
};

/** The props of a component. `Own` adds back what it takes in the terms of the design, such as a `color`. */
export type StrictProps<P, Own = unknown> = Without<P, Look | keyof Own> & Own;
/** The props of a building block for layout or text, which keeps every style prop. Its colors have names. */
export type LayoutProps<P, Own = unknown> = Without<P, Paint | keyof Own> & Painted & Own;

/** Colors for words. The ones that start with `on-` belong on the fill of that name. */
export type TextColor = (typeof words)[number] | Accent;
/** Colors for the ground behind words. */
export type SurfaceColor = (typeof grounds)[number] | "transparent";
/** Colors for lines. */
export type LineColor = (typeof lines)[number];
/** A line around a building block, in one of these colors. */
export type LineStyle = "none" | `${number}px ${"solid" | "dashed"} ${LineColor}`;
export interface Painted {
  /** The color of the words, as the name of a role, a tone or an accent. */
  c?: StyleProp<TextColor>;
  /** The fill, as the name of a role. */
  bg?: StyleProp<SurfaceColor>;
  /** A line around it, such as `1px solid border`. */
  bd?: StyleProp<LineStyle>;
}

/** For actions and messages. */
export interface Toned {
  /**
   * The meaning. Without it, the component takes the accent of the provider.
   * @default undefined
   */
  color?: Tone;
}
/** For marks that also tell categories apart. */
export interface Colored {
  /**
   * A tone gives it a meaning, and an accent tells it apart from others. Without it, the component takes the accent of the
   * provider.
   * @default undefined
   */
  color?: Tone | Accent;
}

/** For fields. Mantine lists the variants of only some of them. */
export interface Framed {
  /**
   * How the field stands out from the page.
   * @default "default"
   */
  variant?: InputVariant;
}

type FactoryOf<C> = C extends ThemeExtend<infer F> ? F : FactoryPayload;
type Tag<C> = C extends keyof React.JSX.IntrinsicElements ? Leftover : never;
/** The props of a component that can render another element. The attributes of that element come along. */
export type PolymorphicProps<C, P> = C extends ElementType
  ? P & Rendered<C> & Omit<ComponentProps<C>, keyof P | "component" | Tag<C>>
  : P & Rendered<ElementType> & { component: ElementType };
interface Rendered<C> {
  /** The element or component to render instead, such as `a`. It takes the attributes of that element too. */
  component?: C;
  /** Renders the root from the props that it needs. Pass all of them on. */
  renderRoot?: (props: any) => any;
}

export type Call<F, P> = F extends { defaultComponent: infer D }
  ? <C = D>(props: PolymorphicProps<C, P>) => ReactElement
  : (props: P & RefAttributes<F extends { ref: infer R } ? R : never> & Rendered<any>) => ReactNode;
export type WithProps<F, P> = F extends { defaultComponent: infer D }
  ? <C = D>(fixed: PolymorphicProps<C, P>) => <L = C>(props: PolymorphicProps<L, P>) => ReactElement
  : (fixed: Partial<P>) => FC<Parameters<Call<F, P>>[0]>;

/** The members of a component of Mantine, whose own parts are strict too. */
export type Statics<C, P, Omitted = never> = {
  // Only parts have a name with a capital letter.
  [
    K in keyof C as string extends K ? never : K extends Omitted | "extend" | "withProps" ? never : K
  ]: K extends Capitalize<K & string> ? Member<C[K]> : C[K];
} & (C extends { extend: unknown }
  ? {
      /** Entry for `components` in `extendTheme`. */
      extend: (
        input: Omit<ExtendComponent<FactoryOf<C>>, "defaultProps"> & { defaultProps?: Partial<P> & DataAttributes },
      ) => MantineThemeComponent;
    }
  : unknown);
/** The members of a component that is a wrapper, or whose props depend on the type of its value. A preset keeps the props. */
export type Members<C, P, Omitted = never> = Statics<C, P, Omitted> & {
  withProps: (fixed: Partial<P>) => FC<P>;
};
// A part without an entry in the theme has none, or `never` when its type ends in an index signature.
type Member<T> = [T["extend" & keyof T]] extends [never]
  ? string extends keyof T
    ? Part<T>
    : T extends (props: infer P) => unknown
      ? ((props: StrictProps<P>) => ReactNode) & Statics<T, unknown>
      : T
  : Strict<T, StrictProps<FactoryOf<T>["props"]>>;
/** A part without an entry in the theme that can render another element, such as Pagination.Next. All are buttons. */
type Part<T> =
  T extends <C>(props: PolymorphicComponentProps<C, infer P>) => unknown
    ? Call<{ defaultComponent: "button" }, StrictProps<P>>
    : never;

/**
 * A component of Mantine that takes the props `P`. `Parts` replaces the members that take a color of their own. Nothing
 * changes at runtime, so a bundler can still drop the unused ones.
 */
export type Strict<C, P, Parts = unknown> = Call<FactoryOf<C>, P> &
  Statics<C, P, keyof Parts> &
  Parts &
  (C extends { withProps: unknown } ? { withProps: WithProps<FactoryOf<C>, P> } : unknown);
