"use client";
import { Stepper as BaseStepper, Burger as BaseBurger, Alert as BaseAlert, getSize, useProps } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import type { ComponentProps } from "react";

import type { StepperStep } from "../components/navigation.js";
import type { Colored, StrictProps, Toned } from "../components/props.js";
import { ToneIcon } from "../patterns/tone-icon.js";
import { isTone } from "../theme/tones.js";
import { useFocusAfter } from "./focus.js";
import { useControllable, type Ownership } from "./model.js";
import { withStatics, type WithStatics } from "./statics.js";

export type StepperProps = StrictProps<Omit<ComponentProps<typeof BaseStepper>, "active">, Colored> &
  Ownership<number, "active", "defaultActive"> & {
    /** The index of the current step, when the application owns it. */
    active?: number;
    /**
     * The index of the step to start from.
     * @default 0
     */
    defaultActive?: number;
    /** Runs with the index of the step a reader selects. */
    onActiveChange?: (index: number) => void;
  };
// Mantine draws large circles beside large words. Here a step is as quiet as other controls, and the sizes keep the
// proportions of Mantine.
const circles: Record<string, string> = {
  xs: "1.25rem",
  sm: "1.375rem",
  md: "var(--aq-control-fixed-xs)",
  lg: "var(--aq-control-fixed-sm)",
  xl: "1.875rem",
};
function Steps({ active, defaultActive, onActiveChange, onStepClick, ...rest }: StepperProps) {
  const [current, set] = useControllable(active, defaultActive ?? 0, onActiveChange);
  const selectable = active === undefined || onStepClick || onActiveChange;
  const { size = "md", iconSize } = useProps("Stepper", null, rest as ComponentProps<typeof BaseStepper>);
  return (
    <BaseStepper
      {...rest}
      active={current}
      __vars={{
        ...(iconSize === undefined && { "--stepper-icon-size": circles[size] }),
        // The number in the circle.
        "--aq-step-fz": "max(0.6875rem, var(--stepper-icon-size) / 2)",
        "--stepper-outline-thickness": "1px",
        "--stepper-fz": `max(var(--aq-type-xs), ${getSize(size, "mantine-font-size")} * 0.875)`,
        // The space around a description.
        "--stepper-spacing": "0px",
      }}
      {...(selectable
        ? {
            onStepClick: (i: number) => {
              set(i);
              onStepClick?.(i);
            },
          }
        : {})}
    />
  );
}
export const Stepper: WithStatics<StepperProps, typeof BaseStepper, { Step: typeof StepperStep }> =
  /* @__PURE__ */ withStatics(Steps, BaseStepper);
export type BurgerProps = StrictProps<Omit<ComponentProps<typeof BaseBurger>, "opened">> &
  Ownership<boolean, "opened", "defaultOpened"> & {
    /** Whether the menu it controls is open, when the application owns the state. */
    opened?: boolean;
    /**
     * Whether the menu it controls starts open.
     * @default false
     */
    defaultOpened?: boolean;
    /** Runs with the next state on each press. */
    onOpenedChange?: (next: boolean) => void;
  };
function NavigationToggle({ opened, defaultOpened, onOpenedChange, onClick, ...rest }: BurgerProps) {
  const [open, set] = useControllable(opened, defaultOpened ?? false, onOpenedChange);
  return (
    <BaseBurger
      aria-expanded={open}
      {...rest}
      opened={open}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) set(!open);
      }}
    />
  );
}
export const Burger: WithStatics<BurgerProps, typeof BaseBurger> = /* @__PURE__ */ withStatics(
  NavigationToggle,
  BaseBurger,
);
export type AlertProps = StrictProps<ComponentProps<typeof BaseAlert>, Toned> &
  Ownership<boolean, "visible", "defaultVisible"> & {
    /** Whether the alert is on the page, when the application owns the state. */
    visible?: boolean;
    /**
     * Whether the alert starts on the page. Set it to let an alert with `onClose` remove itself.
     * @default true
     */
    defaultVisible?: boolean;
    /** Runs with false when a reader dismisses the alert. */
    onVisibleChange?: (next: boolean) => void;
  };
function Notice({ visible, defaultVisible, onVisibleChange, onClose, ref, ...rest }: AlertProps) {
  const [shown, set] = useControllable(visible, defaultVisible ?? true, onVisibleChange);
  // The theme can supply the color and an icon too.
  const { color, icon } = useProps("Alert", null, rest);
  const { ref: root, leave } = useFocusAfter();
  const merged = useMergedRef(ref, root);
  if (!shown) return null;
  return (
    <BaseAlert
      {...rest}
      ref={merged}
      icon={icon === undefined && isTone(color) ? <ToneIcon tone={color} size="1em" /> : icon}
      onClose={() => {
        leave();
        // Legacy alerts with an explicit close action are removed by their parent.
        if (!onClose || defaultVisible !== undefined || visible !== undefined || onVisibleChange) set(false);
        onClose?.();
      }}
    />
  );
}
export const Alert: WithStatics<AlertProps, typeof BaseAlert> = /* @__PURE__ */ withStatics(Notice, BaseAlert);
