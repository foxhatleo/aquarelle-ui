"use client";
import { useEffect, useRef, type FocusEvent, type RefObject } from "react";

/** Handlers for a container. When the control that has focus leaves the page, focus moves to a field that stays. */
export function useRetainedFocus(field: RefObject<HTMLElement | null>) {
  const focused = useRef<Element>(null);
  // Refs cannot do this. StrictMode also detaches the refs of controls that stay. A removal reports no blur.
  useEffect(() => {
    if (!focused.current || focused.current.isConnected) return;
    focused.current = null;
    field.current?.focus();
  });
  return {
    onFocus: (event: FocusEvent) => {
      focused.current = event.target;
    },
    onBlur: () => {
      focused.current = null;
    },
  };
}
