# @aquarelle-ui/react

Use React and React DOM 19.2 or newer in the 19.x line. Install the package and import its stylesheet once.
Aquarelle manages its Mantine dependencies. The root export contains the primitives, hooks and basic patterns.

```sh
npm install @aquarelle-ui/react
```

```tsx
import "@aquarelle-ui/react/styles.css";
import { AquarelleProvider, Button, Group } from "@aquarelle-ui/react";

export function App() {
  return (
    <AquarelleProvider accent="aqua">
      <Group>
        <Button variant="default">Cancel</Button>
        <Button>Save changes</Button>
      </Group>
    </AquarelleProvider>
  );
}
```

For server rendering, spread `getDocumentProps()` on the root `html` element and put `AppearanceScript` in the
head. Both exports are available from `@aquarelle-ui/react/ssr`. Set the same initial scheme on the script and provider.
Without a server, put the JavaScript returned by `appearanceScript()` from `@aquarelle-ui/react/ssr` inside a
`<script>` element in the head of your HTML file, before any stylesheets.
Use one provider per document. Import local styles after Aquarelle. The fonts and reading styles are optional packages.

## Optional workflows

Load `@aquarelle-ui/react/features.css` after the base stylesheet. Choose the entries you need.

| Entry under `@aquarelle-ui/react` | Examples                                          |
| --------------------------------- | ------------------------------------------------- |
| `/chat`                           | Chat, Transcript, Composer, `useChatSession`      |
| `/code`                           | CodeBlock, CodeTabs, DiffViewer, LogViewer        |
| `/data`                           | DataTable, CollectionToolbar, `useLatestQuery`    |
| `/editorial`                      | Figure, Callout, ReadingProgress, TableOfContents |
| `/feedback`                       | ConfirmDialog, NotificationQueue                  |
| `/forms`                          | DateField, DateRange, AsyncChoice, UploadQueue    |
| `/motion`                         | Disclosure, Reveal, `durations`                   |
| `/workspace`                      | AppShell, PageHeader, SplitView, CommandPalette   |

CodeBlock colors 23 languages by its `language`. The highlighter loads when a page first shows such code. On a server,
`highlightCode` from `@aquarelle-ui/react/ssr` returns the `tokens` for a colored first paint.

Pass a default for local state or a value and change handler to control it. Chat accepts a streaming function
or an externally managed session and actions. Network access, persistence and permission checks belong to your app.

## Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
