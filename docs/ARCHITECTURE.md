# Package boundaries

Aquarelle builds ESM packages with TypeScript declarations. Use explicit entry points and keep the dependency graph
acyclic. A theme value starts in `@aquarelle-ui/tokens`. Both the React integration and the static CSS generator read that
data. In a React app, the provider owns the colors, fonts and corners on the root and emits both color schemes. The
React stylesheet holds the fixed sizes. In a standalone HTML document, opt in with `.aq-theme` and the tokens
stylesheet. Use one authority for any given interface.

The React package exposes selected Mantine primitives, their props and hooks through native exports. Component defaults
and styles belong in the theme. Introduce original markup only for a distinct accessibility or interaction contract.
The provider owns one document, including its portals. Multiple providers with independent schemes are unsupported,
and development builds report them.

Applications supply React and React DOM. Matching Mantine packages are managed dependencies. Do not add a second Mantine
provider. Base styles use the Mantine layer, followed by the Aquarelle layer. Unlayered application styles take
precedence, also over the sizes in the stylesheet. The provider's own variables are unlayered. Set them through its
options.

`@aquarelle-ui/react/styles.css` contains only the Mantine files behind the public API. The build finds them by following
the imports of the components this package uses, and stops if one of them has no layer file. A Mantine component that
Aquarelle does not export is unstyled until the application loads its layer file, and those of any components it is built
from that are not already included. See [how to add one](customization.md#using-a-mantine-component-we-do-not-export).
`@aquarelle-ui/react/theme.css` is the Aquarelle layer without any Mantine files. Pair it with Mantine's full
`styles.layer.css`, or with a smaller set that the application maintains. Load either `styles.css` or `theme.css`.

`@aquarelle-ui/react/ssr` exposes document props and appearance initialization outside the client entry point. Keep the
document's initial direction and appearance synchronized with the provider. `defaultAppearance` applies until the
reader chooses one, and a saved choice takes precedence. Use the appearance hook to change or clear it. `appearance`
makes the application the owner instead. Pass a server nonce to the script and provider when required. Nonces do not
authorize arbitrary inline style attributes.

The code entry reaches its highlighter through `import()` alone, in `packages/react/src/code/languages.ts` and
`highlight.ts`. A static import of `grammar.ts` or of a `@shikijs` package elsewhere would load it with every page that
can show code, and the size check rejects that. Nothing from these packages appears in public types. Tokens are drawn as
text, never as HTML from the library. `/ssr` also exports `highlightCode`, because a server component cannot call a
function of the client entry.

Prose styling consumes the semantic variables. Import it explicitly and apply `.aq-prose` to native, trusted article
markup. The application owns rendering, sanitization, heading order and alternative text. The rules sit in an `@scope`
that ends at the root of each component, and they have no specificity, so component classes win in any stylesheet order.
Mantine's static class marks most roots. Add the root class of a new original component to both lists in
[the stylesheet](../packages/prose/src/styles.css). A component test renders every catalog example in an article and
fails when prose changes it.

## Components

Use the root entry for supported primitives, matching prop types, hooks and original components. There is no wildcard
re-export. Keep the original names and the compound API in client files. In server components import a flat name such
as `TabsList` directly since the server cannot access `Tabs.List` on a client reference. Move event handlers and
render props behind a client boundary. Pass only serializable provider options across that boundary.

`AppShell`, `EmptyState` and `TableOfContents` are Aquarelle components with their own props. They are not the Mantine
components of the same name, so Mantine's documentation does not describe them. A props type is named after its
component, such as `ChatMessageProps`. Shorter names such as `Column` and `Notice` get their context from the entry.

Original components share one name for each concept.

| Concept                                                 | Prop                                                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Work in progress that keeps controls usable by keyboard | `pending`. Button and ActionIcon keep Mantine's name, `loading`                           |
| Heading level                                           | `order`, as on Title                                                                      |
| Meaning such as danger or success                       | `tone`. Mantine's components take it through `color`                                      |
| Visible heading                                         | `title`, which takes any node. CommandPalette takes text, because it also names its list  |
| Name the component needs, visible or not                | `label`                                                                                   |
| Part of a layout                                        | The part, such as `sidebar`. It takes a node, or a function where it needs a way to close |
| Function that receives props to spread                  | A `render` prefix, such as `renderTrigger`                                                |

Original components also take `className`, `style`, `id`, `ref`, `data-*` and `aria-*`, typed as `RootProps`. They land on
the outer element unless this table says otherwise. A name such as `aria-label` never goes to an element without a role,
where assistive technology would ignore it.

| Component                        | Outer element                                                                 | ARIA attributes                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| EmptyState                       | The section                                                                   | The section. `aria-label` replaces the title as its name                          |
| ScrollRegion                     | The scrolling element                                                         | The same. `aria-label` replaces `label`. Names apply only while content overflows |
| SkipLink                         | The link                                                                      | The link                                                                          |
| StatusIndicator                  | The outer span                                                                | The same. A name turns it into a group                                            |
| DateField, DateRange             | The group. `id` goes to the first part of the first date                      | The group. `aria-label` replaces `label`                                          |
| AsyncChoice                      | The group. `id` goes to the search field                                      | The group. `aria-label` replaces `label`                                          |
| UploadQueue                      | The outer element. `id` goes to the file picker                               | The file picker. `aria-label` replaces its name                                   |
| FormSection                      | The fieldset                                                                  | The same. `aria-label` replaces the title                                         |
| ErrorSummary                     | The section, which is on the page while there are errors                      | The section. `aria-label` replaces the title                                      |
| SaveBar                          | The outer element                                                             | The same. A name turns it into a group                                            |
| NotificationQueue                | The list, wherever `placement` puts it. The handle has its own `handleRef`    | The list. `aria-label` replaces `label`                                           |
| DataTable                        | The collection with its search field and actions                              | The table. `aria-label` replaces `caption` as its name                            |
| Chat                             | The section                                                                   | The same. A name turns it into a region                                           |
| Transcript                       | The element around the conversation, its edit field and its buttons           | The scrolling region. `aria-label` replaces its name                              |
| ChatMessage                      | The article                                                                   | The article. `aria-label` replaces the name of the speaker                        |
| Composer                         | The element around the suggestions and the message field                      | The same. A name turns it into a group. `labels.prompt` names the field           |
| CollectionToolbar                | The row of controls                                                           | The same. A name turns it into a group. `label` names the search field            |
| AppShell                         | The element around the navigation and the content                             | The same. A name turns it into a group. `labels.navigation` names the navigation  |
| PageHeader                       | The row with the heading and the actions                                      | The same. A name turns it into a group                                            |
| SplitView                        | The element around both panes                                                 | The same. A name turns it into a group. `label` names the divider                 |
| Reveal                           | The panel                                                                     | The same. A name turns it into a group                                            |
| Disclosure                       | The element around the button and the panel                                   | The same. A name turns it into a group. `label` names the button                  |
| Callout                          | The outer element                                                             | The same. A name turns it into a note                                             |
| Figure                           | The figure                                                                    | The same. `aria-label` replaces the caption as its name                           |
| TableOfContents                  | The navigation                                                                | The same. `aria-label` replaces `label`                                           |
| ReadingProgress                  | The bar                                                                       | The same. `aria-label` replaces `label`                                           |
| CodeBlock, DiffViewer, LogViewer | The panel with its toolbar                                                    | The same. A name turns it into a group                                            |
| CodeTabs                         | The tabs with their panels. Each file takes its own attributes as a CodeBlock | The list of tabs. `aria-label` replaces `label`                                   |
| ConfirmDialog, CommandPalette    | Modal's wrapper, which stays on the page while closed                         | The dialog element. `aria-label` replaces the title                               |

Choose an accent on the provider. Its ramp is the primary color. Tones, accents and color roles are registered in the
theme by name, in `packages/react/src/theme/names.ts`, so that every component resolves them. The provider writes only the
variables that a component reads for a name, not the 26 that Mantine derives from each color.

The types in `packages/react/src/components/props.ts` decide which props of Mantine a component takes. They add no code,
and the theme itself can still set what they leave out. [Customization](customization.md#what-a-component-takes) has the rule
for applications.

The theme replaces the names `gray` and `dark`, white and black with the `neutrals` from the tokens package, because
underlying component styles read those steps for lines, fills and quiet text. The provider points each step at a
semantic role, so an override such as `border` reaches every component. In light, white follows `surface-raised` and
black follows `text`. Override those roles, not the theme's own values. Advanced `extendTheme` changes can replace
component defaults and class names. Keep Aquarelle's classes when overriding them, and test focus, press and error
states again.

Each standalone scope explicitly selects its own accent and appearance. Defaults are Aqua and system, including inside
a nested scope. In server-rendered documents `getDocumentProps({ direction, defaultAppearance })` sets the initial
direction and color scheme. Supply the same values to the provider and the same appearance to the script.
