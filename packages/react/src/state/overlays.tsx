"use client";
import {
  Modal as BaseModal,
  Drawer as BaseDrawer,
  ModalRoot as BaseModalRoot,
  DrawerRoot as BaseDrawerRoot,
  ModalStackContext,
  DrawerStackContext,
  useProps,
} from "@mantine/core";
import {
  use,
  type ComponentProps,
  type FocusEvent,
  type FocusEventHandler,
  type MouseEvent,
  type ReactNode,
} from "react";

import type { StrictProps } from "../components/props.js";
import { focusOpener, reveal } from "./focus.js";
import { LayerContext, claimed, useElevation, useLayer } from "./layers.js";
import { useControllable, type Ownership } from "./model.js";
import { withStatics, type WithStatics } from "./statics.js";

export type Visibility = Ownership<boolean, "opened", "defaultOpened"> & {
  /** Whether it is open, when the application owns the state. */
  opened?: boolean;
  /**
   * Whether it starts open. It then appears after hydration and is missing from the server's HTML.
   * @default false
   */
  defaultOpened?: boolean;
  /** Requests a change when you set `opened`. Otherwise reports it. */
  onOpenedChange?: (opened: boolean) => void;
  /** Runs with each request to close, after `onOpenedChange`. */
  onClose?: () => void;
  /** Render the button that opens this. Give it the props, or pass its click event to `onClick`, so focus can return. */
  renderTrigger?: (props: {
    /** Opens it, and notes the pressed button so that focus can return there. */
    onClick: (event?: MouseEvent<HTMLElement>) => void;
    /** Says that the button opens a dialog. */
    "aria-haspopup": "dialog";
    /** Whether the dialog is open. */
    "aria-expanded": boolean;
  }) => ReactNode;
};
type Options<T> = StrictProps<Omit<T, "opened" | "onClose">> & Visibility;
export type ModalProps = Options<ComponentProps<typeof BaseModal>>;
export type DrawerProps = Options<ComponentProps<typeof BaseDrawer>>;
export type ModalRootProps = Options<ComponentProps<typeof BaseModalRoot>>;
export type DrawerRootProps = Options<ComponentProps<typeof BaseDrawerRoot>>;
type Shared = Visibility & {
  closeOnEscape?: boolean;
  zIndex?: string | number;
  onFocus?: FocusEventHandler<HTMLDivElement> | undefined;
};
function usePanel<T extends Shared>(name: string, options: T) {
  const { opened, defaultOpened, renderTrigger, onOpenedChange, onClose, ...rest } = options;
  const [visible, set] = useControllable(opened, defaultOpened ?? false, onOpenedChange);
  const { closeOnEscape = true, zIndex: own, onFocus } = useProps<Shared, null>(name, null, options);
  function close() {
    set(false);
    onClose?.();
  }
  const layer = useLayer(visible, closeOnEscape ? close : undefined);
  const zIndex = useElevation(layer, visible, own);
  function open(event?: MouseEvent<HTMLElement>) {
    focusOpener(event);
    set(true);
  }
  function focus(event: FocusEvent<HTMLDivElement>) {
    onFocus?.(event);
    reveal(event);
  }
  return {
    layer,
    button: renderTrigger?.({ onClick: open, "aria-haspopup": "dialog", "aria-expanded": visible }),
    props: { ...rest, opened: visible, onClose: close, onFocus: focus, closeOnEscape: false, zIndex },
  };
}
/** The header has corners of its own, which must not show where the dialog fills the screen. */
type Corners = Pick<ComponentProps<typeof BaseModalRoot>, "radius" | "fullScreen">;
function useCorners(name: string, options: Corners) {
  // Only a theme sets a radius.
  const { radius = "var(--aq-radius-panel)", fullScreen } = useProps<Corners, null>(name, null, options);
  return fullScreen ? 0 : radius;
}
// Members of a Mantine stack read both their z-index and the Escape events to skip from its context.
function ModalPanel(options: ModalProps) {
  const { layer, button, props } = usePanel("Modal", options);
  const stack = use(ModalStackContext);
  return (
    <>
      {button}
      <LayerContext value={layer}>
        <ModalStackContext
          value={stack && { ...stack, handledEscapeEvents: claimed, getZIndex: () => String(props.zIndex) }}
        >
          <BaseModal {...props} radius={useCorners("Modal", options)} />
        </ModalStackContext>
      </LayerContext>
    </>
  );
}
function DrawerPanel(options: DrawerProps) {
  const { layer, button, props } = usePanel("Drawer", options);
  const stack = use(DrawerStackContext);
  return (
    <>
      {button}
      <LayerContext value={layer}>
        <DrawerStackContext
          value={stack && { ...stack, handledEscapeEvents: claimed, getZIndex: () => String(props.zIndex) }}
        >
          <BaseDrawer {...props} />
        </DrawerStackContext>
      </LayerContext>
    </>
  );
}
function ModalShell(options: ModalRootProps) {
  const { layer, button, props } = usePanel("ModalRoot", options);
  return (
    <>
      {button}
      <LayerContext value={layer}>
        <BaseModalRoot {...props} radius={useCorners("ModalRoot", options)} />
      </LayerContext>
    </>
  );
}
function DrawerShell(options: DrawerRootProps) {
  const { layer, button, props } = usePanel("DrawerRoot", options);
  return (
    <>
      {button}
      <LayerContext value={layer}>
        <BaseDrawerRoot {...props} />
      </LayerContext>
    </>
  );
}
// Preserve component metadata and compound parts without mutating the original exports.
export const ModalRoot: WithStatics<ModalRootProps, typeof BaseModalRoot> = /* @__PURE__ */ withStatics(
  ModalShell,
  BaseModalRoot,
);
export const DrawerRoot: WithStatics<DrawerRootProps, typeof BaseDrawerRoot> = /* @__PURE__ */ withStatics(
  DrawerShell,
  BaseDrawerRoot,
);
export const Modal: WithStatics<ModalProps, typeof BaseModal, { Root: typeof ModalRoot }> = /* @__PURE__ */ withStatics(
  ModalPanel,
  BaseModal,
  { Root: ModalRoot },
);
export const Drawer: WithStatics<DrawerProps, typeof BaseDrawer, { Root: typeof DrawerRoot }> =
  /* @__PURE__ */ withStatics(DrawerPanel, BaseDrawer, { Root: DrawerRoot });
