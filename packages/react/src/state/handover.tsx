"use client";
import { Component, type ReactNode, type RefObject } from "react";

/** The values that a waiting piece leaves behind. */
type Pose = Pick<CSSStyleDeclaration, "clipPath" | "flexShrink" | "strokeDashoffset">;
interface HandoverProps {
  /** Whether the piece still moves around. */
  waiting: boolean;
  piece: RefObject<Element | null>;
  children: ReactNode;
}
const pose = (element: Element): Pose => {
  const { clipPath, flexShrink, strokeDashoffset } = getComputedStyle(element);
  return { clipPath, flexShrink, strokeDashoffset };
};

/**
 * Move a piece from where its animation has it to its value. Browsers start no transition from a value that an animation
 * held, so read that value before React changes the element. This takes the time and curve of the element's own
 * transition, which has none with reduced motion. Only a class can read the page at that moment.
 */
export class Handover extends Component<HandoverProps> {
  override getSnapshotBeforeUpdate({ waiting }: HandoverProps): Pose | null {
    const { current } = this.props.piece;
    return waiting && !this.props.waiting && current ? pose(current) : null;
  }
  override componentDidUpdate(_: HandoverProps, __: unknown, from: Pose | null) {
    const { current } = this.props.piece;
    if (!from || !current) return;
    const { transitionDuration, transitionTimingFunction } = getComputedStyle(current);
    const duration = parseFloat(transitionDuration) * 1000;
    if (!duration) return;
    const to = pose(current);
    // The whole box, in the form that can move on from a piece of it.
    if (from.clipPath !== "none") to.clipPath = "inset(0)";
    const easing = transitionTimingFunction.split(/, (?![^(]*\))/)[0]!;
    current.animate([{ ...from }, { ...to }], { duration, easing });
  }
  override render() {
    return this.props.children;
  }
}
