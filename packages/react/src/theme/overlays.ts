import { durations, motion } from "@aquarelle-ui/tokens";
import type {
  Drawer,
  DrawerCloseButton,
  DrawerRoot,
  HoverCard,
  HoverCardGroup,
  LoadingOverlay,
  Menu,
  MenuSub,
  Modal,
  ModalCloseButton,
  ModalContent,
  ModalRoot,
  Popover,
  Tooltip,
  TooltipGroup,
} from "@mantine/core";

import type { Labels } from "./shared.js";

// A pointer on its way elsewhere should not open anything. Keyboard focus does not wait. Within a group only the first
// one waits, as long as closing lasts until the pointer reaches the next.
const pause = { openDelay: 300, closeDelay: 150 };
const dialog = {
  classNames: { content: "aq-dialog", header: "aq-dialog aq-dialog-header", title: "aq-dialog-title aq-hyphenate" },
  // The cross stays level with the first line of a wrapped title, and its size never adds to the header. It is as far
  // from the edge as the words.
  styles: {
    close: {
      marginBlock: "calc((var(--aq-h3-size) * var(--aq-h3-leading) - var(--cb-size)) / 2)",
      marginInlineEnd: "-0.1875rem",
    },
  },
};
// A dialog replaces the page for a while. A hint only answers the pointer, so it takes the time of feedback.
const pace = { duration: durations.overlay, timingFunction: motion.ease };
const drop = {
  defaultProps: {
    transitionProps: {
      ...pace,
      transition: {
        in: { opacity: 1, transform: "none" },
        out: { opacity: 0, transform: "translateY(-0.5rem)" },
        transitionProperty: "opacity, transform",
      },
    },
  },
};
// The stylesheet moves the panel away from its target by this share of a step. The side can still change once the panel
// has been measured. That must not start a movement, so the share changes over time and not the place itself.
const away = (share: number) => ({ opacity: 1 - share, "--aq-away": share });
const float = {
  transition: { in: away(0), out: away(1), transitionProperty: "opacity, --aq-away" },
  duration: durations.standard,
  timingFunction: motion.ease,
};
const fade = { transition: "fade", duration: durations.fast, timingFunction: motion.ease } as const;

export function overlays(labels: Labels) {
  // The small cross fits the line of a title.
  const close = { "aria-label": labels.close ?? "Close", size: "xs" };
  return {
    ModalCloseButton: { defaultProps: close } satisfies Parameters<typeof ModalCloseButton.extend>[0],
    Modal: { ...drop, ...dialog } satisfies Parameters<typeof Modal.extend>[0],
    // Its parts can stand alone, and then only the root knows the corners.
    ModalContent: { defaultProps: { radius: "var(--modal-radius, var(--aq-radius-panel))" } } satisfies Parameters<
      typeof ModalContent.extend
    >[0],
    ModalRoot: drop satisfies Parameters<typeof ModalRoot.extend>[0],
    DrawerCloseButton: { defaultProps: close } satisfies Parameters<typeof DrawerCloseButton.extend>[0],
    Drawer: dialog satisfies Parameters<typeof Drawer.extend>[0],
    // A Drawer passes through here too. The side it comes from decides how it moves.
    DrawerRoot: { defaultProps: { transitionProps: pace } } satisfies Parameters<typeof DrawerRoot.extend>[0],
    LoadingOverlay: {
      defaultProps: { zIndex: "var(--aq-z-overlay)" },
    } satisfies Parameters<typeof LoadingOverlay.extend>[0],
    Menu: {
      defaultProps: { withInitialFocusPlaceholder: false, position: "bottom-start" },
      classNames: { dropdown: "aq-menu aq-menu-list", item: "aq-menu-item", search: "aq-menu-search" },
    } satisfies Parameters<typeof Menu.extend>[0],
    // The way to a lower item in a submenu crosses the items beside it. Without this the next submenu opens instead.
    MenuSub: {
      defaultProps: { safeAreaPolygon: { blockPointerEvents: true }, transitionProps: float },
    } satisfies Parameters<typeof MenuSub.extend>[0],
    // Menu and HoverCard open as a Popover. A list of choices sets its own time and opens at once.
    Popover: {
      defaultProps: { zIndex: "var(--aq-z-popover)", transitionProps: float },
      classNames: { dropdown: "aq-menu" },
    } satisfies Parameters<typeof Popover.extend>[0],
    // Mantine opens a tooltip on hover only, which hides it from keyboard users. It also closes when the pointer moves
    // onto it, so magnifier users cannot follow a long hint.
    Tooltip: {
      defaultProps: {
        zIndex: "var(--aq-z-popover)",
        events: { hover: true, focus: true, touch: false },
        interactive: true,
        transitionProps: fade,
        ...pause,
      },
    } satisfies Parameters<typeof Tooltip.extend>[0],
    HoverCard: {
      defaultProps: { interactive: true, ...pause },
      classNames: { dropdown: "aq-menu" },
    } satisfies Parameters<typeof HoverCard.extend>[0],
    TooltipGroup: { defaultProps: pause } satisfies Parameters<typeof TooltipGroup.extend>[0],
    HoverCardGroup: { defaultProps: pause } satisfies Parameters<typeof HoverCardGroup.extend>[0],
  };
}
