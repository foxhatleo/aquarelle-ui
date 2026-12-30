import {
  controlHeights,
  controlPaddings,
  fontSizes,
  headingSizes,
  leading,
  motion,
  radii,
  reading,
  shadows,
  spacing,
  zIndex,
  type ColorRole,
  type fonts,
} from "@aquarelle-ui/tokens";

/** What a color role is for, and the role it is read with. A new role fails the type check until it is described. */
export const colorRoles = {
  bg: { purpose: "The page itself.", pair: "text" },
  surface: { purpose: "A quiet group, such as a table header.", pair: "text" },
  "surface-raised": { purpose: "A card, a field or a floating panel.", pair: "text" },
  "surface-hover": { purpose: "Anything under the pointer without a color of its own.", pair: "text" },
  "surface-pressed": { purpose: "A default button while it is held.", pair: "text" },
  text: { purpose: "Body text, labels and headings.", pair: "bg" },
  "text-muted": { purpose: "Hints, captions and other supporting text.", pair: "bg" },
  "text-placeholder": { purpose: "The example inside an empty field.", pair: "surface-raised" },
  "text-disabled": { purpose: "The label of a control that cannot be used yet.", pair: "surface-raised" },
  "text-inverse": { purpose: "Words on a tooltip, which is filled with the text color.", pair: "text" },
  border: {
    purpose: "A quiet line between groups. It is too light to be the only edge of a control.",
    pair: "surface-raised",
  },
  "border-control": { purpose: "The edge of a field, a checkbox or a default button.", pair: "surface-raised" },
  success: { purpose: "Words and marks for something that worked.", pair: "success-bg" },
  "success-bg": { purpose: "The fill behind a success status or message.", pair: "text" },
  "success-border": { purpose: "The edge of the success fill.", pair: "success-bg" },
  warning: { purpose: "Words and marks for something to check first.", pair: "warning-bg" },
  "warning-bg": { purpose: "The fill behind a warning.", pair: "text" },
  "warning-border": { purpose: "The edge of the warning fill.", pair: "warning-bg" },
  danger: { purpose: "Words and marks for a failure, or for an action that loses something.", pair: "danger-bg" },
  "danger-bg": { purpose: "The fill behind a failure.", pair: "text" },
  "danger-border": { purpose: "The edge of the danger fill.", pair: "danger-bg" },
  info: { purpose: "Words and marks for a fact that needs no action.", pair: "info-bg" },
  "info-bg": { purpose: "The fill behind information.", pair: "text" },
  "info-border": { purpose: "The edge of the information fill.", pair: "info-bg" },
  neutral: { purpose: "Words and marks for a state without a judgement.", pair: "neutral-bg" },
  "neutral-bg": { purpose: "The fill behind a neutral status.", pair: "text" },
  "neutral-border": { purpose: "The edge of the neutral fill.", pair: "neutral-bg" },
  accent: { purpose: "Links, outlines and marks for the current item.", pair: "bg" },
  "accent-strong": { purpose: "Links inside an article.", pair: "bg" },
  "accent-subtle": { purpose: "A light button, or a chosen row, option or chip.", pair: "on-accent-subtle" },
  "accent-subtle-hover": { purpose: "A light button under the pointer.", pair: "on-accent-subtle" },
  "on-accent-subtle": { purpose: "Words on the subtle accent.", pair: "accent-subtle" },
  "accent-fill": { purpose: "The primary button, a checked box and other solid marks.", pair: "on-accent" },
  "accent-fill-hover": { purpose: "The primary button under the pointer.", pair: "on-accent" },
  "accent-fill-pressed": { purpose: "The primary button while it is held.", pair: "on-accent" },
  "on-accent": { purpose: "Words and marks on the accent fill.", pair: "accent-fill" },
  "code-bg": { purpose: "A block of code or a literal in a sentence.", pair: "text" },
  "code-keyword": { purpose: "Keywords in highlighted code.", pair: "code-bg" },
  "code-string": { purpose: "Strings in highlighted code.", pair: "code-bg" },
  "code-number": { purpose: "Numbers in highlighted code.", pair: "code-bg" },
  "code-function": { purpose: "Functions, properties and attributes in highlighted code.", pair: "code-bg" },
  "code-type": { purpose: "Types and tags in highlighted code.", pair: "code-bg" },
  "code-comment": { purpose: "Comments in highlighted code.", pair: "code-bg" },
  focus: { purpose: "The outline around the focused control.", pair: "bg" },
  "selection-bg": { purpose: "The fill behind text that the reader selects.", pair: "selection-text" },
  "selection-text": { purpose: "The words inside a selection.", pair: "selection-bg" },
} satisfies Record<ColorRole, { purpose: string; pair: ColorRole }>;

export const colorGroups = {
  Surfaces: /^(bg|surface)/,
  Text: /^text/,
  Borders: /^border/,
  Status: /^(success|danger|warning|info|neutral)/,
  Accent: /^(on-)?accent/,
  Code: /^code/,
  "Focus and selection": /^(focus|selection)/,
};

const levels = {
  h1: "a page title",
  h2: "a section title",
  h3: "a dialog title",
  h4: "the title of an empty state",
  h5: "a minor heading in Geist",
  h6: "the smallest heading in Geist",
} satisfies Record<keyof typeof headingSizes, string>;

type Keys<T> = Record<keyof T, string>;
interface Scale {
  title: string;
  /** How a component takes the same value. */
  prop?: (key: string) => string | undefined;
  uses: Record<string, string>;
}

/** Every token that is not a color, by the part of its name after `--aq-`. */
export const scales: Record<string, Scale> = {
  space: {
    title: "Spacing",
    prop: (key) => `gap="${key}"`,
    uses: {
      "2xs": "Label to hint",
      xs: "Title to its text, chips, choices and text beside a field",
      sm: "Related controls, and the parts or the padding of a small box",
      md: "Fields on a page and the padding of a panel",
      lg: "Form actions, and headed sections in a panel",
      xl: "Headed sections on a page",
      "2xl": "Page regions",
      "3xl": "Wide column gutters",
    } satisfies Keys<typeof spacing>,
  },
  measure: {
    title: "Widths",
    uses: { form: "A short form", column: "A report or a conversation", page: "A page with several columns" },
  },
  radius: {
    title: "Radius",
    prop: (key) => (key in radii ? `bdrs="${key}"` : undefined),
    uses: {
      xs: "Small marks, such as a progress bar",
      sm: "A tighter corner for controls",
      md: "The default for controls",
      lg: "The default for the panel around them",
      xl: "A rounder panel",
      control: "Controls and rows, as set on the provider",
      panel: "Dialogs, cards and other panels, one step above the control",
    } satisfies Keys<typeof radii> & Record<string, string>,
  },
  control: {
    title: "Control height",
    prop: (key) => `size="${key}"`,
    uses: {
      xs: "Toolbars and table rows",
      sm: "Buttons and fields by default",
      md: "Primary actions on a touch screen",
      lg: "A single prominent action",
      xl: "The largest action on a page",
    } satisfies Keys<typeof controlHeights>,
  },
  "control-padding": {
    title: "Control padding",
    prop: (key) => `size="${key}"`,
    uses: {
      xs: "Beside the label of a button in a toolbar",
      sm: "Beside the label of a button by default, and of small ones on touch",
      md: "Beside the label of a primary action on a touch screen",
      lg: "Beside the label of a single prominent action",
      xl: "Beside the label of the largest action",
    } satisfies Keys<typeof controlPaddings>,
  },
  "control-compact": {
    title: "Compact control height",
    uses: { xs: "The smallest compact button" },
  },
  "control-fixed": {
    title: "Compact height that stays on touch",
    uses: { xs: "Icon buttons in a line of text", sm: "Sortable table headers, notices and the cross of an alert" },
  },
  type: {
    title: "Text size",
    prop: (key) => `size="${key}"`,
    uses: {
      xs: "Badges, eyebrows and table details",
      sm: "Controls, labels and hints",
      md: "Paragraphs in the interface",
      lg: "Large controls",
      xl: "The largest controls",
    } satisfies Keys<typeof fontSizes>,
  },
  weight: {
    title: "Weight",
    uses: { label: "Labels, buttons and names", strong: "Headings and the chosen item" },
  },
  leading: {
    title: "Line height",
    uses: {
      compact: "Button text and field labels",
      body: "Interface text, hints and feedback",
      relaxed: "Introductions, messages and code",
    } satisfies Keys<typeof leading>,
  },
  reading: {
    title: "Reading",
    uses: {
      size: "Text of an article",
      leading: "Line height of long passages",
      "cjk-leading": "Line height of Chinese, Japanese and Korean passages",
      measure: "The widest line of an article",
    } satisfies Keys<typeof reading>,
  },
  heading: {
    title: "Headings",
    prop: (key) => (key.endsWith("-size") ? `order={${key[1]}}` : undefined),
    uses: Object.fromEntries(
      Object.entries(levels).flatMap(([level, use]) => [
        [level + "-size", `Text size of ${use}`],
        [level + "-leading", `Line height of ${use}`],
        [level + "-tracking", `Letter spacing of ${use}`],
      ]),
    ),
  },
  font: {
    title: "Typefaces",
    uses: {
      sans: "Text, controls, dates and measurements",
      serif: "Titles and quotations",
      mono: "Strings to check character by character",
    } satisfies Keys<typeof fonts>,
  },
  shadow: {
    title: "Elevation",
    prop: (key) => `shadow="${key}"`,
    uses: {
      sm: "A surface that rests on the page",
      md: "Menus, popovers and other floating panels",
      lg: "Dialogs and notices",
    } satisfies Keys<typeof shadows.light>,
  },
  z: {
    title: "Depth and z-index",
    uses: {
      app: "Custom page headers and fixed toolbars",
      modal: "Modal, Drawer, ConfirmDialog and CommandPalette",
      popover: "Popover, Menu, HoverCard, Tooltip and Select dropdowns",
      overlay: "LoadingOverlay and floating NotificationQueue",
      skip: "SkipLink while it has focus",
      step: "Distance between stacked dialogs",
    } satisfies Keys<typeof zIndex>,
  },
  focus: {
    title: "Focus outline",
    uses: { width: "Thickness of the outline", offset: "Space between the control and the outline" },
  },
  motion: {
    title: "Motion",
    uses: {
      fast: "Color under the pointer, menus and hints",
      standard: "Content that opens or changes in place",
      overlay: "Dialogs and drawers",
      ease: "The curve for all of them",
    } satisfies Keys<typeof motion>,
  },
};
