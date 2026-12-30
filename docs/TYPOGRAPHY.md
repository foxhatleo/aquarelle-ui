# Typography

Interface text is 14px in Geist. Articles are larger, and titles have a serif face.

| Face       | Use                                                                                  |
| ---------- | ------------------------------------------------------------------------------------ |
| Geist      | Text, controls, labels, navigation, dates and measurements                           |
| Newsreader | Page titles, article headings, dialog titles and quotations                          |
| Geist Mono | What people check character by character, such as IDs, filenames, code and key names |

## Text sizes

| Text                     | Size          |
| ------------------------ | ------------- |
| Interface text           | 14px          |
| Chat messages            | 16px          |
| Fields on a touch screen | At least 16px |
| Articles in `aq-prose`   | 17px          |

- Interface text has lines of 21px. It covers the page itself, Text, List, and your own words in a Card, dialog, panel
  or table. The variable is `--aq-type-sm`.
- Give Text or List a `size` for another one. `md` is 16px, one step above the default.
- An Anchor without a `size` is as large as the text around it.
- All sizes follow the font size that people set in their browser.

### Text on guide pages

Set what a page tells its reader like an article, also the line below its title and a tip under an example. Anything
that people use or look up is interface text, such as an example, a table of props or a list of links. Use 12px for
captions and token names only.

## Labels, identifiers and numbers

The stylesheet has three classes to opt in to. They follow the active theme.

- `aq-eyebrow` sets a short label above a title in small capital letters.
- `aq-identifier` sets a literal in monospace. In mixed scripts, put it on a `bdi` element. For an ID field, pass
  `classNames={{ input: "aq-identifier" }}`, so that the label stays in sans.
- `aq-tabular` makes digits equally wide. Put it on the element around numbers that people compare or that change in
  place. Tables and number fields have it already.

```tsx
<p>
  <bdi className="aq-identifier">NW-034</bdi> recorded 16 cm at 06:00 UTC.
</p>
```

Only the station ID needs monospace here. A single date or measurement flows with the text.

## Heading scale

Newsreader looks smaller than Geist at the same size, so its steps stop at 20px. The two levels below use Geist.

| Level | Size       | Face and spacing              |
| ----- | ---------- | ----------------------------- |
| `h1`  | 32 to 44px | Newsreader, `-0.025em`        |
| `h2`  | 26 to 30px | Newsreader, `-0.015em`        |
| `h3`  | 24px       | Newsreader, `-0.005em`        |
| `h4`  | 20px       | Newsreader                    |
| `h5`  | 16px       | Geist                         |
| `h6`  | 14px       | Geist in the muted text color |

- Choose the `order` of a Title for the outline of the page. If it looks too large, borrow the look of another level, as
  in `<Title order={2} size="h4">`.
- The tokens are `--aq-h1-size`, `--aq-h1-leading` and `--aq-h1-tracking`, and the same for every other level.
- Dialog and form section titles use the third step. An EmptyState title has the size of the fourth, in Geist.
- In an article, `h5` and `h6` are as large as its text. A heading has 32px above it down to `h3`, and 24px from `h4`
  on. Below it are 12 or 8px.
- Set `lang` on titles in another language. Chinese, Japanese, Korean, Arabic, Persian and Urdu keep their normal letter
  spacing.
- Titles and the links of an AppShell rail hyphenate words of 18 letters or more by the rules of their `lang`.
  Identifiers, keys and code never gain a hyphen.

## Text in forms

Labels, values, choices, hints and errors are all 14px at the default size. Weight and color tell them apart. A larger
`size` on a field or a choice also enlarges its text. On a touch screen, values and options are at least 16px, because
Safari on iPhone zooms in on smaller text.

A checkbox, radio or switch fits into the line of its words. It stands in the middle of the first line, 8px before them.

| Size | Mark | Words | Line |
| ---- | ---- | ----- | ---- |
| `xs` | 16px | 12px  | 18px |
| `sm` | 18px | 14px  | 21px |
| `md` | 20px | 16px  | 24px |
| `lg` | 22px | 18px  | 27px |
| `xl` | 24px | 20px  | 30px |

`sm` is the default. A switch is as high as the mark, and 4px short of twice as wide. The label is part of the target,
and on a touch screen both answer taps in 44px.

## Line height

The values have no unit, so that they grow with the text. `leading` in `@aquarelle-ui/tokens` holds the first three.
**Foundations → Typography** shows samples.

| CSS variable               | Use                                                            |
| -------------------------- | -------------------------------------------------------------- |
| `--aq-leading-compact`     | Buttons, short labels and status text                          |
| `--aq-leading-body`        | Interface text at every size, including field hints and errors |
| `--aq-leading-relaxed`     | Introductions, chat messages and code                          |
| `--aq-reading-leading`     | Continuous reading and excerpts                                |
| `--aq-reading-cjk-leading` | Chinese, Japanese and Korean passages in prose                 |

## Spacing

| Space        | Size          | Use                                                                |
| ------------ | ------------- | ------------------------------------------------------------------ |
| `2xs`        | 4px           | Label to hint, or the rows of a list of links                      |
| `xs`         | 8px           | Title to its text, chips, badges, choices or text beside a field   |
| `sm`         | 12px          | The parts of a box and related actions                             |
| `md`         | 16px          | Fields and paragraphs on a page                                    |
| `lg`         | 24px          | Form actions after fields on a page, or headed sections in a panel |
| `xl`         | 32px          | Headed sections on a page                                          |
| `2xl`, `3xl` | 48px and 64px | Page regions and wide column gutters                               |

- Group, Stack, Grid and SimpleGrid start with `sm`. Give a Group of chips or badges `gap="xs"`.
- **Let the parent own the space between its children.** Do not add a margin to the gap of a Stack.
- Limit the width of a whole panel with `--aq-measure-form` for a short form, `--aq-measure-column` for a report or chat
  and `--aq-measure-page` for wider layouts. Long articles keep `--aq-reading-measure`.
- Check spacing with a focused field, a wrapped error, mixed scripts and doubled text.

### Space inside a box

The parts of a box are closer to each other than to its edge, which shows that they belong together. So the padding is
the same on all four sides, and every gap is smaller.

| Padding | Boxes                                                                           | Gaps in it                |
| ------- | ------------------------------------------------------------------------------- | ------------------------- |
| 16px    | Paper, Card, Fieldset, Modal, Drawer and other panels                           | 8px and 12px              |
| 12px    | Alert, Callout, notices, Popover, HoverCard, choice cards and other small boxes | 8px                       |
| 4px     | Menus and lists of options                                                      | None. Items have padding. |

- The components do this by themselves. For a small Paper use `p="sm"`, and for a small Card `padding="sm"`.
- Put 8px between a title and its text, and 12px between groups. One line that belongs to the title, such as the
  description of a PageHeader, follows it without a gap.
- Align what is in a box to its padding, unless it has a surface of its own.
- An EmptyState is roomier, with a padding of 24px and gaps of 12px.
- A panel can hold a whole page, such as a report. Its headed sections then stand 24px apart.

### Control sizes

A Button, a field, an ActionIcon and a CloseButton of the same size have the same height.

| Size | Height | Button padding | Icon |
| ---- | ------ | -------------- | ---- |
| `xs` | 28px   | 8px            | 16px |
| `sm` | 36px   | 12px           | 18px |
| `md` | 44px   | 14px           | 20px |
| `lg` | 48px   | 16px           | 21px |
| `xl` | 56px   | 20px           | 23px |

- `sm` is the default of buttons and fields. Use `xs` in toolbars and table rows and for the actions of a block, and `md`
  for a primary action on a touch screen.
- Keep `lg` for a single prominent action and `xl` for the largest one on a page.
- The icon is the one in an ActionIcon or a CloseButton, if it is 1em wide.
- A compact button has half the padding of its size, and `compact-xs` has the 6px of `compact-sm`.
- On a touch screen, the sizes below `md` are 44px high and no padding is below 12px.
- The variables are `--aq-control-*` and `--aq-control-padding-*`.

### Buttons in a line of text

Bordered and full-size buttons go beside fields and other buttons. In a row or column of text, use a subtle one with
`className="aq-flush"`.

- **A Button** then takes the room of its words, so that they meet the text edge. Its box shows under the pointer and
  reaches 6px past the words at the sides and about 4px above and below. Leave at least 10px there.
- **An ActionIcon or a CloseButton** with `size="xs"` is then 24px high, on touch too, and adds nothing to the height of
  the line.
- On a touch screen, leave 16px between such a button and the next control, so that each has room for a finger.

## Labels that wrap

Let labels grow in height, because translations are longer.

- Buttons and statuses keep whole words. A badge keeps its whole label in a table cell, but shortens it in a tight row.
  Use StatusIndicator there when every word matters.
- Let a Group of several buttons wrap. A ButtonGroup wraps onto full rows by itself.
- The options of a SegmentedControl wrap too. Use Select when they would fill more than two rows.
- On a screen narrower than 480px, a horizontal Stepper becomes one column, and Pagination shows the page count instead
  of the numbers. In a narrow panel on a wide screen, use a vertical Stepper.
- Table is compact, with rows of about 38px. The rows of a DataTable are 46px high. Both share their text size, headers
  and title.

## Local fonts

The system fonts work without any files. For ours, install the fonts package and import it once.

```ts
import "@aquarelle-ui/fonts/styles.css";
```

- Serve the WOFF2 files that your build emits with the application. The browser loads only the subsets that a page
  needs.
- If you use only the sans face, import `@aquarelle-ui/fonts/sans.css` instead.
- Preload a face only if you measured that it helps, with the same URL and cross-origin mode.
- For faces of your own, declare them with `@font-face` and name them in the `fonts` option of the provider. A stack can
  hold a CSS variable with one fallback, such as `var(--brand, system-ui), sans-serif`.

### While a font loads

Until Newsreader arrives, titles show `Newsreader Fallback`. The fonts package fits the system's Georgia to the width
and height of Newsreader, so that titles keep their lines. They can still move once on Android, which has no Georgia,
and in Firefox, which starts no second face while the first one loads.

For your own face, declare a fallback with `size-adjust`, `ascent-override`, `descent-override` and `line-gap-override`,
and name it after that face in the stack. Measure both faces first, and test with an empty and a full cache.

## Mixed scripts

- Set the language and direction on the document, and pass the same direction to the provider. Set `lang` on passages in
  another language and `dir` on those that run the other way.
- Put a name of unknown direction into a `bdi` element. Code always runs from left to right.
- Chinese, Japanese and Korean text uses the fonts of the system. For headings, you can add a regional serif before the
  generic family. Avoid slanted text and tight letter spacing there.
- Translate visible labels, accessible names, empty states and errors together, and let long words wrap at 320px.

## Printing

- A ScrollRegion prints all of its content, and long code wraps. Code blocks print without their buttons.
- A table prints in smaller type. About nine columns fit on a portrait page. Print a wider one in landscape, or offer
  fewer columns.
- An open Modal or Drawer prints in full after the page. Close it to print the page alone.
- In an article, headings stay with the text below them, and a closed `details` element prints its content.
- A link to another site prints its address. Turn that off in your own CSS.

```css
@media print {
  .aq-prose a::after {
    content: none;
  }
}
```
