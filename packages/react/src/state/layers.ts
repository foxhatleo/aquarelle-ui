import { zIndex as levels } from "@aquarelle-ui/tokens";
import { createContext, use, useLayoutEffect, useState } from "react";

import { useStore } from "./store.js";

/** An open surface that can answer Escape. Without a dismiss function it is locked and still protects those below. */
export interface Layer {
  parent: Layer | null;
  dismiss: (() => void) | undefined;
  /** Dialogs receive the lowest free z-index and return the one they use. Other layers leave this out. */
  place?: (floor: number) => number;
  /** Whether it is on screen. An open one that is not leaves Escape to those below. */
  shown?: (() => boolean) | undefined;
}
export const LayerContext = createContext<Layer | null>(null);

// Open layers, bottom to top. One keyboard answers for the whole page, so the list is shared by every React root.
const layers: Layer[] = [];
/** Mantine's own stacks skip an event found here. Every Escape joins it, including those that close nothing. */
export const claimed = new WeakSet<KeyboardEvent>();

function answer(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  const target = event.target;
  // An open list or menu closes itself first. Mantine's dialogs yield to the same two markers.
  if (target instanceof Element && target.getAttribute("data-mantine-stop-propagation") === "true") return;
  const surface = event
    .composedPath()
    .find((node) => node instanceof Element && node.matches("[data-mantine-escape-popover],[aria-modal=true]"));
  if (surface instanceof Element && surface.hasAttribute("data-mantine-escape-popover")) return;
  // Claim the key before deciding. A stack ignores event.repeat and would close the next level while the key is held.
  claimed.add(event);
  // Safari reports the key that ends a composition with code 229 after composing has stopped.
  if (event.repeat || event.isComposing || event.keyCode === 229) return;
  layers.findLast((layer) => layer.shown?.() ?? true)?.dismiss?.();
}

function descends(layer: Layer | null, from: Layer) {
  for (let node = layer; node; node = node.parent) if (node === from) return true;
  return false;
}

let mounted = 0;
/** Join the page's stack while open. Provide the result through LayerContext to the surface's own content. */
export function useLayer(opened: boolean, dismiss: (() => void) | undefined, shown?: () => boolean): Layer {
  const parent = use(LayerContext);
  const [layer] = useState<Layer>(() => ({ parent, dismiss }));
  useLayoutEffect(() => {
    Object.assign(layer, { parent, dismiss, shown });
  });
  // Mantine listens from an ordinary effect as soon as a panel mounts, even a closed one. Listen before it does.
  useLayoutEffect(() => {
    if (!mounted++) window.addEventListener("keydown", answer, true);
    return () => {
      if (!--mounted) window.removeEventListener("keydown", answer, true);
    };
  }, []);
  useLayoutEffect(() => {
    if (!opened) return;
    // Children run their effects first, so a surface that opens with its content belongs below it.
    const above = layers.findIndex((other) => descends(other, layer));
    layers.splice(above < 0 ? layers.length : above, 0, layer);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
    };
  }, [opened, layer]);
  return layer;
}

// Just above the top dialog. It stays there after that dialog closes, until another one opens.
let above = 0;
const watchers = new Set<() => void>();
function arrange() {
  let floor = -Infinity;
  for (const { place } of layers) if (place) floor = Math.max(floor, place(floor) + levels.step);
  above = floor;
  for (const notify of watchers) notify();
}
const topmost = {
  subscribe: (notify: () => void) => {
    watchers.add(notify);
    return () => void watchers.delete(notify);
  },
  getSnapshot: () => Math.max(levels.overlay, above),
};
/** The z-index of a surface that stays usable above every open dialog. */
export const useElevationAbove = () => useStore(topmost);

/**
 * Paint a dialog above those already open. A numeric zIndex is a minimum, because a theme default gives every dialog the
 * same one. A closing dialog keeps its place until its exit transition ends.
 */
export function useElevation(layer: Layer, opened: boolean, zIndex: string | number | undefined): string | number {
  const [elevation, elevate] = useState<number>();
  const base = levels.modal;
  const own = Number(zIndex ?? base);
  useLayoutEffect(() => {
    const place = (floor: number) => {
      // A CSS variable has no number to compare, so dialogs above it continue from the ones below.
      const index = Math.max(floor, Number.isNaN(own) ? base : own);
      elevate(index);
      return index;
    };
    Object.assign(layer, { place });
    if (opened) arrange();
  }, [layer, opened, own, base]);
  return (Number.isNaN(own) ? undefined : elevation) ?? zIndex ?? base;
}
