# Accessibility

The target is [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). The library covers its components, and you check complete
tasks on the finished site.

## Responsibilities

| The library checks                                                                             | You supply                                                                                |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Text, accent, selection, disabled label and feedback pairs in both schemes                     | Contrast on your own surfaces, photographs, component colors and styles                   |
| Default focus indicators, dialog dismissal, keyboard movement and focus return in tested flows | Logical order, focus that nothing clips or covers, landmarks and keyboard access to tasks |
| Labels for close buttons, pagination arrows and color sliders                                  | Translated text, names for icon buttons and alternatives for images                       |
| Field descriptions, error associations and keyboard access to password visibility              | When to validate, an error summary, focus on failure and live updates                     |
| Reduced motion and simulated forced colors for covered controls                                | The same preferences in your own motion, graphics and embedded content                    |
| A keyboard stop for scroll regions that overflow                                               | Labels for them, table captions and headers, and room for wide content                    |

## Build a page

- Use a native element first. Set `lang` and `dir` on the document, and on passages in another language.
- Put `SkipLink` before repeated content and give its target `tabIndex={-1}`.
- Name every icon button, and label each group of radio buttons or checkboxes.
- Name every Progress and RingProgress with `aria-label`. With `indeterminate` there is no value to read, so the name is
  all that screen readers get.
- [Translate the built-in labels](customization.md#language) on the provider. `eyeDropperButtonProps` and
  `visibilityToggleButtonProps` replace the default object, so include an `aria-label` when you pass one.
- Underline links in text, and never let color alone carry a meaning.
- Keep progress messages outside a region that is `inert`.

### Loading buttons

Button and ActionIcon keep keyboard focus while `loading`, and ignore clicks, keys and form submission. Screen readers
may not announce the change, so show a status such as `<output>Saving…</output>` beside it. Style the state with
`[data-loading]`, because `:disabled` does not match it.

### Reduced motion

When the system asks for less motion, components change at once. Three things still show something.

- A Menu, Popover or HoverCard fades in without moving.
- A Progress or RingProgress with `indeterminate` pulses in one place instead of gliding.
- The Loader keeps turning, so put words beside it.

Check transitions of your own.

## Theme checks

`contrastIssues` lists every pair of colors that is too faint, with its ratio and minimum. Run it for each scheme when
you change the accent or `colors`.

```ts
import { contrastIssues, semanticColors } from "@aquarelle-ui/tokens";

const overrides = { text: "#201e28" };
const issues = contrastIssues({ ...semanticColors("jade", "light"), ...overrides });
```

It reads opaque hex colors. Measure the rendered result where opacity, gradients or images play a part, also on disabled
controls, some of which Mantine fades.

| What                                                | At least                                         |
| --------------------------------------------------- | ------------------------------------------------ |
| Text, also when it is large                         | 4.5 to 1                                         |
| Focus rings, edges of controls and meaningful icons | 3 to 1 against the colors beside them            |
| Pointer targets                                     | 24 by 24 CSS pixels, or enough space around them |
| Targets on touch screens                            | 44 by 44 CSS pixels                              |

WCAG lists a few [exceptions for small targets](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

### Touch screens

Where the main pointer is a finger, controls answer taps in an area of at least 44 by 44. Fields use text of at least 16
pixels, because Safari on iPhone zooms in on smaller text.

- Leave 8 pixels between stacked choices, so that their areas do not overlap. A checkbox without a visible label, as in
  a table, is 18 pixels wide and needs that space on every side.
- Give `UnstyledButton` a size. It has none of its own.
- A few things stay smaller: links in a sentence, the cross on a chosen value, buttons inside a field, and the steppers
  of a NumberInput or the stars of a Rating in a narrow space. The parts of a date are as wide as their digits, and the
  days of its calendar are 38 pixels wide on a screen of 320.

## Testing with assistive technology

Run the automated checks in [Development](DEVELOPMENT.md) first. Record the build, OS, browser, assistive technology,
language, task and outcome. File an issue for each barrier with the smallest example, and repeat the task after a fix.

1. **Keyboard.** Go through the guide's toolbar, story list, controls and examples with Tab, Shift+Tab, arrows, Space,
   Enter and Escape. Focus returns from each overlay, and its ring shows on every surface and never under a sticky
   header.
2. **Screen readers.** Use VoiceOver with Safari on macOS and iOS, and NVDA with Firefox on Windows. Read the article by
   heading, the table by row and column, the skip link, wide code, language changes and status names.
3. **Forms.** In Settings, submit an empty address, repair the error and hear that it was saved. Approve a record with
   the keyboard, where focus returns to the renamed action, and repeat in RTL.
4. **Display settings.** Try Windows contrast themes, reduced motion, touch, 400% zoom, 200% text size, wider text
   spacing and a width of 320 CSS pixels.
5. **Language and type.** Repeat core tasks without web fonts, with long translations and with mixed Latin and CJK text,
   in both schemes with a warm and a cool accent.

## Testing complete workflows

- **Chat.** Read backwards during a reply, stop and retry, without fragments that interrupt. With a Japanese IME, Enter
  confirms the candidate. In the Transcript decision example, toggle the preview. Check that the focused button
  stays still and that jumping to the latest reading works during review.
- **Command palette.** In the field notes example, search for “offline”, then “estuary”. Listen for the delayed
  loading message and the error. Check for a single announcement of the selected command on recovery. Enter should
  open Station 4 and return focus to the trigger.
- **Code.** Block clipboard access and select a line by hand without its number. Check that a second attempt to copy is
  announced, then source links and the browser history.
- **Data.** Move the splitter both ways, filter a remote table, select some rows and archive a page. Focus stays
  available, and the count and scope of the selection are clear.
- **File picker.** In a dialog, open FileButton with Enter and Space. Cancel in the system picker. Check that the dialog
  stays open, focus returns to the named button and the previous result stays visible. Select the same file twice and
  check that the action runs both times.
- **Forms.** Follow the error summary to both dates, cancel and retry an upload, and reset. The feedback names the file.
  Drag files from the desktop onto a field and an upload queue, then add the same ones with the keyboard.
- **Motion.** Turn on reduced motion during a transition. Hidden panels are unavailable at once.
- **Notices.** Open a dialog, raise a floating notice and press F8. It is announced once and can be read, and F8, Escape
  and the last dismissal return to the dialog.
