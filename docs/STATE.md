# State ownership

Pass a value to keep the state in your application, or a default to leave it to the component.

```tsx
import { Button, Modal } from "@aquarelle-ui/react";
import { useState } from "react";

export function Review() {
  const [opened, setOpened] = useState(false);
  return (
    <>
      {/* Your application decides. */}
      <Modal
        title="Review import"
        opened={opened}
        onOpenedChange={setOpened}
        renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}
      />
      {/* The dialog keeps its own state. */}
      <Modal title="Shortcuts" renderTrigger={(trigger) => <Button {...trigger}>Shortcuts</Button>} />
    </>
  );
}
```

- **A value you pass wins.** The callback only asks for a change, which you can accept, delay or ignore.
- A default counts once, when the component mounts. To start again, give the component another `key`.
- Only `undefined` selects local state. Pass `null` or an empty array for an empty selection that you control.
- Keep the same owner until the component unmounts. Do not copy its state into yours with an effect.

`useControllable(value, initial, onChange)` gives a component of your own the same behavior.

## Fields and surfaces

| Component                                                                       | Controlled                      | Local                                                         | Change                                                   |
| ------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------- |
| Text fields, select, slider, file input, pagination, tabs, accordion and groups | `value`                         | `defaultValue`                                                | `onChange`                                               |
| Checkboxes, switches, radio                                                     | `checked`                       | `defaultChecked`                                              | `onChange` with native event                             |
| Select search and menu                                                          | `searchValue`, `dropdownOpened` | `defaultSearchValue` where supported, `defaultDropdownOpened` | `onSearchChange`, `onDropdownOpen` and `onDropdownClose` |
| Combobox, through `useCombobox`                                                 | `opened`                        | `defaultOpened`                                               | `onOpenedChange`                                         |
| Password visibility                                                             | `visible`                       | `defaultVisible`                                              | `onVisibilityChange`                                     |
| Menu, Popover and NavLink                                                       | `opened`                        | `defaultOpened`                                               | `onChange`                                               |
| Modal, Drawer, their Root parts, Tooltip, HoverCard and Burger                  | `opened`                        | `defaultOpened`                                               | `onOpenedChange`                                         |
| ColorInput picker                                                               | `dropdownOpened`                | `defaultDropdownOpened`                                       | `onDropdownChange`                                       |
| Alert                                                                           | `visible`                       | `defaultVisible`                                              | `onVisibleChange`                                        |
| Stepper                                                                         | `active`                        | `defaultActive`                                               | `onActiveChange`                                         |
| Spoiler                                                                         | `expanded`                      | `defaultExpanded`                                             | `onExpandedChange`                                       |
| Provider                                                                        | `appearance`                    | `defaultAppearance`, then the saved choice                    | `onAppearanceChange`                                     |

- **Alert.** With `onClose` alone, you remove the alert yourself. Add `defaultVisible` to let it also close by itself.
- **RangeSlider.** A thumb stops at its neighbour. Set `pushOnOverlap` to move both.
- **Provider.** Pass the same `appearance` to `getDocumentProps` and `AppearanceScript`. A reset asks you for `system`.

## Dialogs and focus

Spread the props of `renderTrigger` onto the button that opens a dialog, so that focus can return there. A handler that
wraps its `onClick` has to pass the event on.

If a button of your own opens the dialog, focus it first. Safari does not focus a button on click.

```tsx
<Button
  onClick={(event) => {
    event.currentTarget.focus();
    setOpened(true);
  }}
>
  Review
</Button>
```

- `Menu.Target` and `Popover.Target` focus their button for you. When you control a Popover, its target needs a click
  handler of its own.
- A dialog, menu or tooltip that starts open is missing from the server's HTML. See [server
  rendering](server-rendering.md#nextjs-layout).
- Escape closes the surface that opened last. You need no `Modal.Stack`.
- `closeOnEscape={false}` on a dialog, or a pending confirmation, also protects the dialogs below it.
- A dialog appears above those already open. A numeric `zIndex` is a minimum. Use the numbers in `zIndex` from
  `@aquarelle-ui/tokens` for dialog props. The stack cannot compare CSS expressions. For a custom sticky header,
  use `z-index: var(--aq-z-app)` to keep it below dialogs.

## Tooltips and hover cards

They open on hover and on keyboard focus. The pointer waits 300 ms, which `openDelay` changes.

- Put neighbours in a `Tooltip.Group` or `HoverCard.Group`, so that only the first one waits.
- Pass `events={{ hover: true, focus: true, touch: true }}` when a tap should open one too.
- Set `interactive={false}` on a tooltip that must not cover the controls beside it.
- `opened` without `onOpenedChange` keeps the surface as it is.
- Give a hover card a focusable target. Use a dialog for a task.

## Text typed before hydration

A reader can type into server markup before React takes over. Composer, CollectionToolbar, DataTable, AsyncChoice,
DateField and DateRange keep that text and report it once through the usual callback, so **a change callback can run without a key
press**. It also runs for a value that the browser restores after a reload.

React roots that share a page each need their own `identifierPrefix`. Otherwise their IDs repeat and early text can get
lost.

## Workflow interactions

| Component                               | Controlled                                                             | Local                                 | Change                               |
| --------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- | ------------------------------------ |
| Disclosure                              | `expanded`                                                             | `defaultExpanded`                     | `onExpandedChange`                   |
| ConfirmDialog, AppShell, CommandPalette | `opened`                                                               | `defaultOpened`                       | `onOpenedChange`                     |
| NotificationQueue                       | `items`                                                                | `defaultItems`, `push` on `handleRef` | `onDismiss`                          |
| CodeBlock, DiffViewer, LogViewer        | `wrap`                                                                 | `defaultWrap`                         | `onWrapChange`                       |
| CodeTabs                                | `value`                                                                | `defaultValue`                        | `onChange`                           |
| Chat                                    | `session`                                                              | `stream`, `defaultMessages`           | `onSend` and the other actions       |
| Chat, Composer                          | `draft`                                                                | `defaultDraft`                        | `onDraftChange`                      |
| Chat, Composer                          | `attachments`                                                          | `defaultAttachments`                  | `onAttachmentsChange`                |
| CommandPalette, AsyncChoice             | `query`                                                                | `defaultQuery`                        | `onQueryChange`                      |
| SplitView                               | `size`                                                                 | `defaultSize`                         | `onSizeChange`, `onSizeChangeEnd`    |
| CollectionToolbar                       | `search`                                                               | `defaultSearch`                       | `onSearchChange`                     |
| DataTable                               | `query`, `selection`                                                   | `defaultQuery`, `defaultSelection`    | `onQueryChange`, `onSelectionChange` |
| DateField, DateRange, AsyncChoice       | `value`                                                                | `defaultValue`                        | `onChange`                           |
| UploadQueue                             | `items`, with `onAdd`, `onCancel`, `onRetry`, `onRemove` and `onReset` | `upload`                              | `onItemsChange`                      |
| TableOfContents                         | `active`                                                               | `defaultActive`                       | `onActiveChange`                     |
| ReadingProgress                         | `value`                                                                | `defaultValue`                        | `onChange`                           |

- `useChatSession` and `useUploads` keep the same state in a parent. Spread the result on Chat or UploadQueue.
- Save a SplitView size in `onSizeChangeEnd`, which runs once. `onSizeChange` runs for every step of a drag.
- `onItemsChange` belongs to a queue that has `upload`. An UploadQueue with `items` does not take it.
- An `active` that you pass to TableOfContents never moves by itself.

See [workflows](WORKFLOWS.md) for resets, cancellation and migration, and
[your own session](CONVERSATION.md#your-own-session) for a chat with a store.
