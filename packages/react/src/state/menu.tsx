"use client";
import {
  Menu as BaseMenu,
  type MenuProps as BaseProps,
  type MenuSubItemProps,
  type MenuSubProps,
  type MenuTargetProps as BaseTargetProps,
} from "@mantine/core";

import type { MenuItem } from "../components/overlays.js";
import type { Strict, StrictProps, Toned } from "../components/props.js";
import { withOpener } from "./focus.js";
import { withStatics, type WithStatics } from "./statics.js";

export type MenuProps = StrictProps<BaseProps>;
export type MenuTargetProps = StrictProps<BaseTargetProps>;
function Surface(props: MenuProps) {
  return <BaseMenu {...props} />;
}
function Opener({ children, ...rest }: MenuTargetProps) {
  return <BaseMenu.Target {...rest}>{withOpener(children)}</BaseMenu.Target>;
}
export const MenuTarget: WithStatics<MenuTargetProps, typeof BaseMenu.Target> = /* @__PURE__ */ withStatics(
  Opener,
  BaseMenu.Target,
);
type SubItem = Strict<typeof BaseMenu.Sub.Item, StrictProps<MenuSubItemProps, Toned>>;
interface Parts {
  Target: typeof MenuTarget;
  Item: typeof MenuItem;
  Sub: Strict<typeof BaseMenu.Sub, StrictProps<MenuSubProps>, { Item: SubItem }>;
}
// The other two are Mantine's own, with the types above.
const parts = { Target: MenuTarget } as Parts;
export const Menu: WithStatics<MenuProps, typeof BaseMenu, Parts> = /* @__PURE__ */ withStatics(
  Surface,
  BaseMenu,
  parts,
);
