import { accents, durations } from "@aquarelle-ui/tokens";
import {
  type Accordion,
  type Alert,
  type Avatar,
  type AvatarGroup,
  type Badge,
  type Blockquote,
  type Card,
  type Code,
  type Collapse,
  type Indicator,
  type Kbd,
  type Progress,
  type RingProgress,
  type ScrollArea,
  type ScrollAreaAutosize,
  type Skeleton,
  type Spoiler,
  type Table,
  type Timeline,
  type Title,
  type TitleProps,
  isNumberLike,
} from "@mantine/core";

import { ink, type Labels, movement, opening } from "./shared.js";
import { isTone, toneEdge } from "./tones.js";

const edge = (props: { color?: string; variant?: string }) =>
  isTone(props.color) && (props.variant ?? "light") === "light" ? toneEdge(props.color) : undefined;

const visibleBar = { defaultProps: { type: "auto" } } as const;

const advance = { transitionDuration: durations.fast };

const meters = {
  Progress: {
    classNames: { root: "aq-meter" },
    // Mantine picks white or black by the light scheme alone. A section with a color replaces the ink.
    styles: { label: { "--progress-label-color": ink() } },
  } satisfies Parameters<typeof Progress.extend>[0],
  // A Progress passes through here too.
  ProgressRoot: {
    defaultProps: advance,
    classNames: { root: "aq-meter" },
  } satisfies Parameters<typeof Progress.Root.extend>[0],
  RingProgress: { defaultProps: advance } satisfies Parameters<typeof RingProgress.extend>[0],
};

/** The tracking, the face and the color of a title. It can borrow the size of another level, which then decides its look. */
function level({ order = 1, size }: TitleProps): Record<string, string> {
  const name = size === undefined || isNumberLike(size) ? `h${order}` : String(size);
  if (/^h[1-3]$/.test(name)) return { "--aq-title-tracking": `var(--aq-${name}-tracking)` };
  // The last two keep the sans face at a text size, where the serif would look small.
  const [last] = /[56]/.exec(name.startsWith("h") ? name : `${order}`) ?? [];
  return {
    ...(last && { "--mantine-font-family-headings": "var(--aq-font-sans)" }),
    ...(last === "6" && { "--aq-title-color": "var(--aq-text-muted)" }),
  };
}

const title = {
  classNames: { root: "aq-title aq-hyphenate aq-focus" },
  vars: (_, props) => ({ root: level(props) }),
} satisfies Parameters<typeof Title.extend>[0];

export function display(labels: Labels) {
  return {
    // Accordion and NavLink open their panels with this.
    Collapse: { defaultProps: movement } satisfies Parameters<typeof Collapse.extend>[0],
    Accordion: {
      defaultProps: opening,
      classNames: (_, props) => ({
        control:
          props.variant === "filled" || props.variant === "separated"
            ? "aq-accordion-control aq-hover aq-accordion-rounded"
            : "aq-accordion-control aq-hover",
      }),
    } satisfies Parameters<typeof Accordion.extend>[0],
    // Without an explicit variant the upstream badge and chip skip their contrast resolver.
    Badge: {
      defaultProps: { variant: "filled" },
      classNames: { root: "aq-badge" },
      vars: (_, props) => ({ root: { "--badge-bd": edge(props) } }),
    } satisfies Parameters<typeof Badge.extend>[0],
    Blockquote: {
      classNames: (_, props) => ({ root: props.icon ? "aq-quote" : "aq-quote aq-quote-plain", cite: "aq-cite" }),
    } satisfies Parameters<typeof Blockquote.extend>[0],
    Avatar: {
      // For `color="initials"`.
      defaultProps: { allowedInitialsColors: [...accents] },
      classNames: (_, props) =>
        !props.color && (!props.variant || props.variant === "light") ? { placeholder: "aq-avatar" } : {},
    } satisfies Parameters<typeof Avatar.extend>[0],
    // The default overlap covers the last letter of the initials below it.
    AvatarGroup: { defaultProps: { spacing: "var(--aq-space-2xs)" } } satisfies Parameters<
      typeof AvatarGroup.extend
    >[0],
    ...meters,
    // A bar that waits for the pointer gives no sign that a list goes on. Autosize passes its own default down.
    ScrollArea: visibleBar satisfies Parameters<typeof ScrollArea.extend>[0],
    ScrollAreaAutosize: visibleBar satisfies Parameters<typeof ScrollAreaAutosize.extend>[0],
    Skeleton: { classNames: { root: "aq-skeleton" } } satisfies Parameters<typeof Skeleton.extend>[0],
    Spoiler: { defaultProps: opening, classNames: { control: "aq-more" } } satisfies Parameters<
      typeof Spoiler.extend
    >[0],
    Title: title,
    // Without an explicit color the upstream alert keeps the accent as its background.
    Alert: {
      defaultProps: { color: "info", closeButtonLabel: labels.dismiss ?? "Dismiss" },
      classNames: {
        root: "aq-alert",
        wrapper: "aq-alert-row",
        icon: "aq-alert-icon",
        body: "aq-alert-body",
        message: "aq-alert-message",
        closeButton: "aq-alert-close",
      },
      vars: (_, props) => ({ root: { "--alert-bd": edge(props) } }),
    } satisfies Parameters<typeof Alert.extend>[0],
    // A picture that fills a section of a card has the corners of the card, which cuts off what lies outside them.
    Card: { styles: { section: { "--image-radius": 0, "--bi-radius": 0 } } } satisfies Parameters<
      typeof Card.extend
    >[0],
    Code: { classNames: { root: "aq-code" } } satisfies Parameters<typeof Code.extend>[0],
    Kbd: { classNames: { root: "aq-key" } } satisfies Parameters<typeof Kbd.extend>[0],
    Table: {
      defaultProps: { captionSide: "top", horizontalSpacing: "sm", verticalSpacing: "xs" },
      classNames: { table: "aq-table aq-tabular", th: "aq-heading-cell", caption: "aq-table-caption" },
    } satisfies Parameters<typeof Table.extend>[0],
    Indicator: {
      classNames: { root: "aq-indicator-host", indicator: "aq-indicator aq-tabular" },
      defaultProps: { inline: true },
      vars: (_, { color }) => ({ root: { "--indicator-text-color": ink(color) } }),
    } satisfies Parameters<typeof Indicator.extend>[0],
    Timeline: {
      defaultProps: { bulletSize: 16 },
      classNames: { root: "aq-timeline", itemBullet: "aq-bullet" },
      vars: (_, { color }) => ({ root: { "--tl-icon-color": ink(color) } }),
    } satisfies Parameters<typeof Timeline.extend>[0],
  };
}
