"use client";
import {
  Popover as BasePopover,
  usePopoverContext,
  useProps,
  type PopoverProps as BaseProps,
  type PopoverTargetProps as BaseTargetProps,
} from "@mantine/core";
import { useFocusReturn } from "@mantine/hooks";
import type { ReactNode } from "react";

import type { StrictProps } from "../components/props.js";
import { withOpener } from "./focus.js";
import { LayerContext, useLayer } from "./layers.js";
import { withStatics, type WithStatics } from "./statics.js";

export type PopoverProps = StrictProps<BaseProps>;
export type PopoverTargetProps = StrictProps<BaseTargetProps>;

/** Answer Escape for the surrounding popover context, wherever focus is. */
export function FloatingLayer({
  enabled,
  dismiss,
  children,
}: {
  enabled: boolean;
  dismiss?: () => void;
  children: ReactNode;
}) {
  const ctx = usePopoverContext();
  const returnFocus = useFocusReturn({ opened: ctx.opened, shouldReturnFocus: false });
  const layer = useLayer(ctx.opened && !ctx.disabled && enabled, () => {
    // Move focus while the surface is still open. A closed hover card would open again when focus reaches its target.
    const panel = document.getElementById(ctx.getDropdownId());
    if (!panel || panel.contains(document.activeElement)) returnFocus();
    if (dismiss) dismiss();
    else {
      ctx.onClose?.();
      ctx.onDismiss?.();
    }
  });
  return <LayerContext value={layer}>{children}</LayerContext>;
}

function Panel({ children, ...props }: BaseProps) {
  const { closeOnEscape = true, opened, onChange, onDismiss } = useProps("Popover", null, props);
  // A popover pinned open without a callback cannot close, so it must not hold Escape back from its dialog.
  const closable = opened === undefined || !!onChange || !!onDismiss;
  return (
    <BasePopover {...props} closeOnEscape={false}>
      <FloatingLayer enabled={closeOnEscape && closable}>{children}</FloatingLayer>
    </BasePopover>
  );
}
function Opener({ children, ...rest }: PopoverTargetProps) {
  return <BasePopover.Target {...rest}>{withOpener(children)}</BasePopover.Target>;
}
export const PopoverTarget: WithStatics<PopoverTargetProps, typeof BasePopover.Target> = /* @__PURE__ */ withStatics(
  Opener,
  BasePopover.Target,
);
export const Popover: WithStatics<PopoverProps, typeof BasePopover, { Target: typeof PopoverTarget }> =
  /* @__PURE__ */ withStatics(Panel, BasePopover, { Target: PopoverTarget });
