# @aquarelle-ui/react

## 0.2.0

### Upgrading translations

If you check translations with `CompleteLabels`, add `commandPalette.loading` to each translation. Partial label sets
still work and fall back to “Loading commands” in English.

### New features

- **Transcript.** Set `followPaused` to keep a choice in view while a preview below it grows or shrinks. Readers can
  still scroll or jump to the latest message. Releasing the pause preserves the position of readers who scrolled back.
- **CommandPalette.** Pass `filter={false}` to display results in the order your search returns them. Set `pending`
  while loading to disable commands and announce `labels.loading` for slower searches. The highlight follows the
  command ID when results refresh. If the command disappears, Enter waits for a new selection.
- **FileButton.** Open the native file picker from a `Button` or `ActionIcon`. The `onPick` callback receives a
  `File`, or a `File[]` with `multiple`. Users can select the same file again. Cancelling skips the callback.

  ```tsx
  <FileButton multiple onPick={attach} renderTrigger={(props) => <Button {...props}>Attach files</Button>} />
  ```

## 0.1.1

The browser setup guide shows where to import `appearanceScript()` and how to run it before stylesheets load.
The package now depends on `@aquarelle-ui/tokens` 0.1.1 or a compatible patch.
The package homepage now links to [Storybook](https://aquarelle.leoliang.com/).

## 0.1.0

First release for React and React DOM 19.2 or later in the 19.x line. Import `@aquarelle-ui/react/styles.css` once
and wrap the document in one `AquarelleProvider`. The package includes the Mantine dependencies it uses.

### What you can build

- **Interfaces.** The root entry includes layout, navigation, typography, fields and dialogs. The provider sets the
  accent, appearance, direction, locale and labels. Nested dialogs handle Escape one level at a time.
- **Workspaces.** Use `/workspace` for the app shell, command palette and split panes. Drag a divider, use the arrow
  keys or click the divider and then its destination. Escape cancels placement.
- **Forms and data.** Combine `/forms` date fields, async choices and upload queues with `/data` tables, filters and
  selection. Use `/feedback` for confirmations and notices.
- **Conversations.** The `/chat` entry supports streaming, attachments, citations, approvals and recovery after an
  interrupted reply. The application supplies the transport and decides what to save.
- **Reading and code.** Use `/editorial` for articles and navigation, `/code` for syntax highlighting and diffs, and
  `/motion` for transitions that follow reduced motion preferences.

Load `@aquarelle-ui/react/features.css` after the base stylesheet for these optional entries.
For server rendering, import `getDocumentProps` and `AppearanceScript` from `@aquarelle-ui/react/ssr`.
Use the same initial appearance on the document, script and provider.

### Moving from a development build

- Use `defaultAppearance="system"` for an initial preference. For a controlled value, replace `preference` and
  `onPreferenceChange` with `appearance` and `onAppearanceChange`.
- Use `pending` on SaveBar, `order` on EmptyState, `tone="danger"` on ConfirmDialog and `sidebar` on AppShell.
  Remove the `decrease` and `increase` translations from SplitView.
- Set corners on the provider. Use named color roles such as `c="text-muted"` in place of `c="dimmed"`.
  Check custom styles against the narrower component prop types.
