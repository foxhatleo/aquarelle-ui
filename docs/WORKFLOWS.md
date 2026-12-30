# Building with workflows

Each workflow has an entry of its own, apart from the root one. Import the base stylesheet first and
`features.css` once after it. In the App Router, put functions, callbacks and hooks behind a client boundary.

```tsx
"use client";

import "@aquarelle-ui/react/styles.css";
import "@aquarelle-ui/react/features.css";
import { AquarelleProvider } from "@aquarelle-ui/react";
import { Chat, type ChatStream } from "@aquarelle-ui/react/chat";

const replay: ChatStream = async function* ({ prompt, signal }) {
  signal.throwIfAborted();
  yield "The field log lists a depth of 16 cm.";
  if (prompt.includes("source")) yield { type: "citation", title: "Gauge log", href: "#gauge" };
};

export function Survey() {
  return (
    <AquarelleProvider>
      <h1 id="gauge">Gauge log for 06:00 (16 cm)</h1>
      <Chat stream={replay} suggestions={["Show the source"]} />
    </AquarelleProvider>
  );
}
```

| To build                                                         | Import from `@aquarelle-ui/react` |
| ---------------------------------------------------------------- | --------------------------------- |
| [A chat with a model](#ai-conversation)                          | `/chat`                           |
| [Replies with Markdown](#formatted-replies)                      | `/chat`                           |
| [Code, a diff or a log](#code-and-changes)                       | `/code`                           |
| [An article or a report](#research-workspace)                    | `/editorial`                      |
| [Content that opens in place](#transitions)                      | `/motion`                         |
| [Confirmations and notices](#motion-and-feedback)                | `/feedback`                       |
| [A page with navigation, panes and commands](#field-inbox)       | `/workspace`                      |
| [A table to search, sort and select](#station-records)           | `/data`                           |
| [A form with dates, a server search and files](#survey-settings) | `/forms`                          |

The examples use sample data. Open one in Storybook and expand **View source** for its tested code. Your application owns
routing, authentication, permissions, storage, translation and every network request.

## Conversation and review

### AI conversation

Let people ask a model and follow its reply. Import `Chat` from `@aquarelle-ui/react/chat` and see the
[AI conversation](../apps/storybook/src/examples/conversation.tsx) example.

- Give each conversation its own `key`, and define `renderPart` outside the component.
- An approval in the browser proves nothing. Check permissions on the server and run each `approvalId` once.
- **Stop** ends the reply, but cannot take back what a server has already done.

[Building a conversation](CONVERSATION.md) covers streaming, files, approvals, retries and sessions of your own.

### Formatted replies

Show the Markdown that most models write. Copy the [Formatted replies](../apps/storybook/src/examples/markdown.tsx) recipe,
and install `react-markdown` and `remark-gfm` yourself.

- Keep HTML as text. A model may repeat text from strangers, so do not add a plugin such as `rehype-raw`.
- Use both exports, `renderMarkdown` and `steady`. The [conversation guide](CONVERSATION.md#formatted-replies) shows how.

### Code and changes

Show source files, diffs and logs. Import `CodeBlock`, `CodeTabs`, `DiffViewer` or `LogViewer` from
`@aquarelle-ui/react/code` and see the [Code and changes](../apps/storybook/src/examples/developer.tsx) example.

- `DiffViewer` expects a finished text diff with a sign on each changed line. It does not compare two files.
- `CodeBlock` and `CodeTabs` color a source by its `language`. Each language loads when a page first shows it. Most are
  small, but Ruby takes about 189 kB. See [colors in code](customization.md#colors-in-code).
- `LogViewer` shows and copies the last 200 lines. Remove secrets before you pass a log.

### Research workspace

Guide readers through a long text. Import `Figure`, `Callout`, `TableOfContents` and `ReadingProgress` from
`@aquarelle-ui/react/editorial` and see the [Research workspace](../apps/storybook/src/examples/research.tsx) example.

- Give each linked heading a stable ID and `tabIndex={-1}`, so that keyboard focus follows the link.
- Give each Figure a caption, and describe in text what the picture shows.

## Surfaces and interaction

### Transitions

Open content in its place. Import `Disclosure`, or `Reveal` for a control of your own, from `@aquarelle-ui/react/motion` and
see the [Transitions](../apps/storybook/src/examples/transitions.tsx) example.

- Closed content stays mounted and cannot be used. Before you hide a Reveal, move focus to the control that opens it.
- Reduced motion in the system settings turns every effect off.
- Put content that is wider than the panel in a `ScrollRegion`.

### Motion and feedback

Confirm what cannot be undone, and report the rest. Import `ConfirmDialog` and `NotificationQueue` from
`@aquarelle-ui/react/feedback` and see the [Motion and feedback](../apps/storybook/src/examples/feedback-flow.tsx) example.

- Ask only before something is lost for good. Do everything else at once and offer Undo in a notice.
- People can hide a slow confirmation while it goes on. Keep the dialog mounted and `opened`, because anything else aborts
  the `signal` of `onConfirm`.
- Set a deadline for the request, and check an uncertain outcome before you retry. The server has to refuse a duplicate.
- When a deletion starts, dismiss the notice with its Undo.

Render one floating queue near the root of the app, and mention F8 in your keyboard help, because it moves focus there.

### Field inbox

Frame an application. Import `AppShell`, `PageHeader`, `SplitView` and `CommandPalette` from
`@aquarelle-ui/react/workspace` and see the [Field inbox](../apps/storybook/src/examples/workspace.tsx) example.

- Place AppShell in your `main` landmark, and call the `close` that `sidebar` receives from each link. With `fullPage`, set
  the margin of the body to zero.
- On a narrow page, AppShell shows a Navigation button above the content. To put it in the row of the title, pass the content
  as a function, which receives the button.
- To resize a SplitView, drag the divider or click it and then click its destination. Escape cancels placement.
- A narrow SplitView stacks its panes. To show one at a time, set `compactPane` and move focus into the pane that appears.
- Set `shortcut` on one CommandPalette only.

### Search for a command

By default, CommandPalette checks every word you type against the label and `keywords` of each command. To search
other content, control `query` with `onQueryChange` and pass `filter={false}`. The palette shows every command in the
order you supply. The [field notes example](../apps/storybook/src/components/command-palette-ranked.tsx) searches
the text of each note, so typing “estuary” can turn up “Open Station 4”.

Set `pending` as soon as the query changes and pass an empty list until the new results arrive. The field stays
editable. A slower search announces `labels.loading` once. The example uses `useLatestQuery` from
`@aquarelle-ui/react/data` to ignore late answers. If a request fails, clear `pending`, keep the list empty and set
`labels.noMatches` to explain how to retry, all in the same render. Restore the usual message on the next search.

When refreshing the same query, you can keep showing the previous commands. They are disabled while pending. Keep
each command’s `id` stable so the highlight follows it if the order changes. If it disappears, Enter waits until you
choose another command with the arrow keys, change the query or reopen the palette.

## Data and forms

### Station records

Search, sort and select records. Import `DataTable` from `@aquarelle-ui/react/data` and see the
[Station records](../apps/storybook/src/examples/collection.tsx) example, which also has stories for a server and a lost
connection.

- Pass all `rows`, or one page as `result` with its `total`. Define `columns` outside the component, or a large table sorts
  again on every render.
- Selection continues across pages and filters. Name the scope of a bulk action, and check permissions for every ID on the
  server.
- Pass `matchIds` only if you know every match, because Select all adds all of them.
- Let the surrounding panel set the side padding for the search, pager and selection actions. An inline
  `NotificationQueue` above the table takes no space until it has a message.

For a server, `useLatestQuery` drops answers that arrive late. Its key has to include every input of the request.

```tsx
import { DataTable, initialQuery, useLatestQuery, type Column } from "@aquarelle-ui/react/data";
import { useState } from "react";

import { fetchPage, type Station } from "./server";

const columns: Column<Station>[] = [{ id: "name", label: "Station", value: ({ name }) => name, sortable: true }];

export function Stations() {
  const [query, setQuery] = useState(initialQuery);
  const page = useLatestQuery(JSON.stringify(query), (signal) => fetchPage(query, signal));
  return (
    <DataTable
      caption="Stations"
      columns={columns}
      getId={({ id }) => id}
      query={query}
      onQueryChange={setQuery}
      result={(page.status === "ready" ? page.data : page.previous) ?? { rows: [] }}
      pending={page.status === "pending"}
      error={page.status === "failed" && "The stations did not load."}
    />
  );
}
```

To render the first page on the server, import `queryRows` and `initialQuery` from `@aquarelle-ui/react/ssr`. Pass the page
on as `{ initial: { key, data } }`, the last argument of `useLatestQuery`.

### Survey settings

Collect dates, a choice from a server and files. Import `FormSection`, `DateField`, `DateRange`, `AsyncChoice`,
`UploadQueue`, `ErrorSummary` and `SaveBar` from `@aquarelle-ui/react/forms` and see the
[Survey settings](../apps/storybook/src/examples/settings-flow.tsx) example.

- **Keep every edit and file when a save fails.** Say so in the `status` of SaveBar, and let people save again.
- Reset to the last save. Ask first if that drops files, because nobody can type them again.
- Validate on submission and move focus to ErrorSummary. Validate again on the server, files included.

#### Dates

DateField takes one day, and DateRange the first and last day of a period. People type a date part by part or choose it
in a calendar.

- A value is `YYYY-MM-DD`, or an empty string while a part of the date is missing.
- The `locale` of the provider decides the order of day, month and year and the first day of the week. `en` puts the
  month first, so pass `en-GB` for British dates.
- Screen readers hear "From", "Through" and "No date set", which are not on the page. Translate them and the other words
  with `labels.dateField` and `labels.dateRange` on the provider.
- `min` and `max` hold back the form, and so does a period that ends before it starts. Show your own reason with
  `error`.

#### Files

FileButton opens the system picker for an action such as attaching files to a message. Spread the props from
`renderTrigger` onto a Button or an ActionIcon with an accessible name. The button never submits a form. Disabling
FileButton also disables its hidden input and discards a choice that arrives while disabled.

- `onPick` receives a File, or a File array with `multiple`. Show the result beside the button.
- The input clears before the callback, so the same file can be chosen again. Cancelling or choosing nothing leaves the
  result alone. The picker stops the input’s cancel event from bubbling to a surrounding dialog.
- `accept` guides the picker. Check the files in your application.

FileInput sends its files with the form. UploadQueue uploads them right away and holds them only in memory. People can
also drop files on both.

- A drop has to match `accept`. FileInput names a refused file below the field, and the queue lists it in a row with the
  reason.
- A FileInput without `multiple` takes one file at a time.

UploadQueue needs more care.

- Unmounting or resetting the queue cancels its transfers. A Stepper unmounts its other steps, so call `useUploads` above
  it.
- Files that are `queued` or `uploading` are not on your server yet. Wait for them before you save.
- Your application stores the returned IDs and deletes partial uploads.
- Pass `describeError` to explain a failure in words that are safe to show.
- When you wrap the `onAdd` of `useUploads`, pass on its second argument. It holds the reasons for refused files.

#### Reset

A native reset reaches fields in closed panels too, but not in one that was never opened. Controlled fields keep their
values until your `onReset` changes them. To ask first, call `preventDefault()` there, which keeps every edit and transfer.

## Adoption

Load the feature styles on one route and replace a single pattern. Keep your data in its current store and pass it through
the controlled props, which [state ownership](STATE.md) lists. Check the keyboard, both appearances and the server markup
before the next route.
