# Design principles

Aquarelle takes its cue from the lightness of a watercolor sketch. Give a page a clear shape, a warm ground and a few
deliberate marks, and keep it quiet enough to read after an hour of work.

## Type before decoration

Read the page with every illustration hidden. The headings alone should tell the reader where they are.

- Set the page title in the serif face, and labels and measurements in sans. Keep monospace for strings that people
  check character by character, such as identifiers and code.
- Use sentence case, visible labels and concrete verbs. Name a problem and the next action in the same sentence.
- Keep continuous text at the reading measure. A list of records can use the available width.

See [typography](docs/TYPOGRAPHY.md) for sizes, spacing and fonts.

## Paper and ink

Choose a color by its role. **Foundations → Color** in the guide shows each role with its purpose and contrast.

- Use the background for the page, the surface for a quiet group and the raised surface for a card or floating panel.
- Separate groups with space before you add a line. Reserve shadows for surfaces that overlap others.
- What answers the pointer without a color of its own takes the hovered surface. In dark, a raised, chosen, hovered or
  pressed fill is lighter than the one before it.
- Fill one item of a menu at a time.

### Actions

- Keep the accent for the primary action and put it last in reading order, after Cancel or Reset.
- Use the danger tone for an action that loses something, on the button that opens a confirmation and on the one that
  confirms it.

### Status colors

Success, warning, danger, information and neutral always come with words and a mark of their own.

- Use the tone itself, such as `--aq-danger`, for words and marks, `--aq-danger-bg` for the fill behind them and
  `--aq-danger-border` for its edge. The edge color is too light for text.
- Show a failure inside a component as a box with the danger fill, edge and mark. Its message keeps the text color, so
  that a long one stays readable.
- Use a badge for a category and a status for a state that changes.
- Use an accent on a badge, an avatar or a part of a chart to tell categories apart. It says nothing about a state.
- **Some accents sit close to a tone**, such as Aqua to information and Rose to danger. A status, a light badge and an
  alert have an edge to tell them apart, so prefer a default button beside them.

Aqua is blue because readers expect it on links. For screens with many information messages, choose an accent further
away, such as Rose or Plum.

### States

- Keep disabled labels legible and explain what they wait for nearby. Give loading and empty states a useful sentence.
- A chosen link and the current page have a fill and a heavier label. Only a Callout has a bar at its side, with square
  corners there. A chosen row has a fill and a checked box.
- Focus is always an outline.
- An invalid field has an edge twice as thick as a valid one.

## Rhythm and movement

Use small steps of space within a field, medium ones between fields and large ones between sections. Keep the parts of a
box closer to each other than to its edge. Expect labels to wrap, and use logical properties so that a layout also works
from right to left.

- **Corners.** Controls, pictures and small boxes take the `radius` of the provider. A panel around them is one step
  rounder. No component has corners of its own.
- An item close to the edge of its panel takes the panel's radius minus the space between them. Chips and suggestions
  are pills, which tells them from buttons.
- **Movement.** Take each time and curve from the motion tokens, and use longer movement only to explain where something
  comes from. A menu or panel beside its target moves 6px away from it as it fades in, a dialog drops 8px, and a drawer
  comes from its side. Items of a list or menu change at once, because the pointer crosses many of them.
- **Progress.** Respect reduced motion, and never let an animation be the only sign of progress.
- Keep native scrollbars and the preferences of the operating system.

## Illustration and icons

The drop and the estuary are original marks for the guide. Keep illustration out of routine tasks.

- Use the outlined icons of [Phosphor](https://phosphoricons.com) in the bold weight and the current color. Their lines
  are then about as heavy as the text beside them. A filled icon only marks what is on, such as a set bookmark.
- An icon takes 16px beside words of 14px and 20px in an Alert. In an ActionIcon it follows the size of the button, from
  16 to 23px. The small arrow of a control that opens or sorts something is as large as its words.
- Every button that closes something is the same quiet cross without a box. It is small in a dialog, a notice and an
  Alert, level with the first line and about as far from the edge as the words.
- Draw an action with the icon people expect. A trash can deletes and a cross closes. Do not type a character such as
  "+" or "×" instead, because it is thinner and smaller than an icon.
- Hide decorative SVGs from assistive technology and name the control that holds an icon.
- Mirror directional arrows in right-to-left layouts.

## Source of truth

[Token definitions](packages/tokens/src) supply the CSS, the React theme and the values in the guide. **Foundations →
Tokens** lists each variable with its purpose and prop.

To add a color role, define its purpose and backgrounds, add light and dark values, extend the contrast checks and show
it in a real task. A single screen rarely justifies a new one.
