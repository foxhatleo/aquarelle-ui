"use client";
import { useIsomorphicEffect } from "@mantine/hooks";
import { useId, useRef, useState, type AnimationEvent, type ReactNode } from "react";

import { CaretRightBold } from "../icons/phosphor.js";
import { Button } from "../state/actions.js";
import { type Ownership, useControllable } from "../state/model.js";
import { groupProps, type RootProps } from "../state/root.js";

/** How a panel appears. "fade" and "instant" do not move, and "instant" does not animate at all. */
export type Effect = "expand" | "fade" | "slide" | "scale" | "instant";
interface Motion {
  /** The content of the panel. It stays mounted while hidden. */
  children: ReactNode;
  /**
   * How the panel appears. When the system asks for reduced motion, every effect is instant.
   * @default "expand"
   */
  effect?: Effect;
  /**
   * Let direct children, or the items of a single list, arrive one after another. "instant" ignores it.
   * @default false
   */
  stagger?: boolean;
}
/** Root attributes go to the panel. */
export interface RevealProps extends Motion, RootProps<HTMLDivElement> {
  /** Whether the panel shows. A hidden one cannot receive focus, so move focus out before hiding it. */
  visible: boolean;
}
const isArrival = (name: string) => name === "aq-reveal-item";
/**
 * Entries arrive once each time the panel opens. Then the rule goes away, because their animations would start again
 * whenever a tab hides the open panel and shows it.
 */
function useArrival(visible: boolean, stagger: boolean) {
  const [shown, remember] = useState(visible);
  const [arriving, arrive] = useState(false);
  if (visible !== shown) {
    remember(visible);
    // Entries that are still arriving when the panel closes continue, or they would flash while it fades.
    if (visible) arrive(stagger);
  }
  function onAnimationEnd({ animationName, currentTarget }: AnimationEvent) {
    if (!isArrival(animationName)) return;
    const others = currentTarget.getAnimations({ subtree: true }) as Partial<CSSAnimation>[];
    if (!others.some((other) => isArrival(other.animationName ?? ""))) arrive(false);
  }
  return { arriving, onAnimationEnd };
}
export function Reveal({ children, visible, effect = "expand", stagger = false, ...rest }: RevealProps) {
  const staggered = stagger && effect !== "instant";
  const { arriving, onAnimationEnd } = useArrival(visible, staggered);
  return (
    <div
      {...groupProps("aq-reveal", rest)}
      data-effect={effect}
      data-visible={visible}
      data-stagger={(staggered && arriving) || undefined}
      inert={!visible}
      aria-hidden={!visible}
      onAnimationEnd={onAnimationEnd}
    >
      <div>{children}</div>
    </div>
  );
}
/** Root attributes go to the element around the button and the panel. */
export type DisclosureProps = Motion &
  Ownership<boolean, "expanded", "defaultExpanded"> & {
    /** The text of the button. */
    label: ReactNode;
    /** Whether the panel is open, when the application owns the state. */
    expanded?: boolean;
    /**
     * Whether the panel starts open.
     * @default false
     */
    defaultExpanded?: boolean;
    /** Requests a change when you set `expanded`. Otherwise reports it. */
    onExpandedChange?: (next: boolean) => void;
  } & RootProps<HTMLDivElement>;
export function Disclosure({
  children,
  label,
  expanded,
  defaultExpanded,
  onExpandedChange,
  effect = "expand",
  stagger = false,
  ...rest
}: DisclosureProps) {
  const [open, set] = useControllable(expanded, defaultExpanded ?? false, onExpandedChange);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const focused = useRef(false);
  useIsomorphicEffect(() => {
    if (
      !open &&
      focused.current &&
      (document.activeElement === document.body || document.getElementById(id)?.contains(document.activeElement))
    )
      trigger.current?.focus();
  }, [open, id]);
  return (
    <div {...groupProps("aq-disclosure", rest)}>
      <Button
        ref={trigger}
        className="aq-flush"
        variant="subtle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => set(!open)}
        leftSection={<CaretRightBold />}
      >
        {label}
      </Button>
      <div
        onFocusCapture={() => {
          focused.current = true;
        }}
        onBlurCapture={() => {
          focused.current = false;
        }}
      >
        <Reveal id={id} visible={open} effect={effect} stagger={stagger}>
          {children}
        </Reveal>
      </div>
    </div>
  );
}
