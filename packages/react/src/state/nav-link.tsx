"use client";
import { NavLink as BaseNavLink, type NavLinkProps as BaseProps } from "@mantine/core";
import type { ComponentProps, ElementType, KeyboardEvent, ReactElement, ReactNode } from "react";

import type { PolymorphicProps, Statics, StrictProps, WithProps } from "../components/props.js";
import { useControllable } from "./model.js";
import { withStatics } from "./statics.js";

export type NavLinkProps = StrictProps<BaseProps>;

type ParentProps = NavLinkProps &
  Omit<ComponentProps<"button">, keyof NavLinkProps> & {
    children: ReactNode;
    href?: undefined;
    component?: undefined;
    renderRoot?: undefined;
  };
// Without href, a parent renders a button. Only a ref can tell the difference, so other props stay as they are.
type LinkRef<C> = C extends "a"
  ? | { ref?: undefined }
    | {
        /** Where the link leads. A parent without it renders a button that shows and hides its nested links. */
        href: string;
      }
    | { children?: undefined }
  : unknown;
type NavLinkComponent = Statics<typeof BaseNavLink, NavLinkProps, "withProps"> & {
  withProps: WithProps<{ defaultComponent: "a" }, NavLinkProps>;
  (props: ParentProps): ReactElement;
  <C = "a">(props: PolymorphicProps<C, NavLinkProps> & LinkRef<C>): ReactElement;
};
interface Props extends BaseProps {
  href?: string;
  component?: ElementType;
  renderRoot?: (props: Record<string, unknown>) => ReactNode;
  onKeyDownCapture?: (event: KeyboardEvent<HTMLElement>) => void;
  onKeyUp?: (event: KeyboardEvent<HTMLElement>) => void;
}

const Base = BaseNavLink as (props: Props) => ReactNode;
function Destination({ opened, defaultOpened, onChange, ...props }: Props) {
  const [open, set] = useControllable(opened, defaultOpened ?? false, onChange);
  const { children, href, component, renderRoot, disabled, attributes, onKeyDownCapture, onKeyUp } = props;
  const parent = !!children;
  // An anchor without a destination cannot be reached with the keyboard.
  const button = component === "button" || (parent && href === undefined && !component && !renderRoot);
  return (
    <Base
      {...props}
      opened={open}
      onChange={(next: boolean) => {
        if (!disabled) set(next);
      }}
      {...(parent && {
        // Mantine toggles on every Space it receives, even a prevented one. Stop the repeats of a held key before it.
        onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
          onKeyDownCapture?.(event);
          if (!event.repeat || (event.key !== " " && event.key !== "Enter")) return;
          event.preventDefault();
          event.stopPropagation();
        },
      })}
      {...(button ? { component: "button" } : {})}
      {...(button && parent
        ? {
            attributes: { ...attributes, root: { disabled, ...attributes?.root } },
            // Mantine toggles when Space goes down. Some engines also click when it comes up.
            onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
              onKeyUp?.(event);
              if (event.key === " ") event.preventDefault();
            },
          }
        : {})}
    />
  );
}
export const NavLink: NavLinkComponent = /* @__PURE__ */ withStatics(Destination, BaseNavLink) as NavLinkComponent;
