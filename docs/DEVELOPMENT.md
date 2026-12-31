# Development and verification

Use the [pinned toolchain](../README.md#development). A fresh checkout needs access to the npm registry and the browsers
of Playwright. It needs no account, credentials or hosted service.

| Command                | Result                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm build`           | Emit the four packages into their own dist directories                                         |
| `pnpm storybook`       | Build dependencies and serve the guide on loopback port 6006                                   |
| `pnpm verify:static`   | Check Oxfmt, Oxlint, types, package settings, code length and links in Markdown after building |
| `pnpm test:unit`       | Check semantic roles, the public API and workspace rules                                       |
| `pnpm test:components` | Mount source components in StrictMode on three engines and check their contracts               |
| `pnpm build:stories`   | Produce static Storybook locally                                                               |
| `pnpm test:stories`    | Exercise built examples and scan for accessibility failures and stock library neutrals         |
| `pnpm test:browser`    | Run interactions, focus and computed style checks on three engines                             |
| `pnpm test:visual`     | Compare reference screens in a pinned browser image. Requires Docker                           |
| `pnpm test:package`    | Pack and install into isolated consumers, then build and inspect the running applications      |
| `pnpm release:check`   | Rehearse versioning without changing source files                                              |
| `pnpm release:publish` | Pack what a release would upload. Only `--confirm` uploads it                                  |
| `pnpm verify`          | Run the complete local gate                                                                    |

- **Build before you check.** `pnpm build` first, because most checks read the packages in `dist`. The browser tests and
  `pnpm test:stories` read the static Storybook, so run `pnpm build:stories` for them too.
- **The slow suites run in parts.** Use `pnpm test:stories --shard=1/4` and `pnpm test:browser --project=firefox` or
  `--shard=1/3`. All parts together equal the full run.
- **Several can run at once.** Give each browser run its own `PLAYWRIGHT_PORT` and `PLAYWRIGHT_OUTPUT`. The three
  consumers of `pnpm test:package`, which are `minimal`, `vite` and `next`, can run side by side.

Look at a change in Docs and in Playground, with the mouse and the keyboard, at a narrow and a wide width. The direction
in the toolbar turns the layout but keeps the English words, so punctuation lands on the wrong side. Judge right-to-left
text in **Workflows → Localized records**, which has its own words in German, Arabic and Japanese.

### Choose a test

| To check                                            | Write                                                        |
| --------------------------------------------------- | ------------------------------------------------------------ |
| Callbacks, focus, names, cancellation and selectors | A component test in `packages/react/test/*.browser.test.tsx` |
| Complete examples, the catalog and page geometry    | A Playwright test in `tests/browser`                         |
| Rules of the workspace and values without a page    | A unit test in `tests` or `packages/react/test/*.test.ts`    |

Before you commit a fix, run its new test against the previous commit and see it fail.

**Browser tests** run with three workers and a 25-second limit per test. Split long journeys at independent steps.
When focus can scroll the page, measure both edges of a gap together after focus moves. Let the locator wait for a
stable target before using pointer coordinates. Use the Playwright clock to hold a sample in progress while testing
cancellation or to advance time between movements when a menu checks pointer speed. Repeat a suspect case locally
with `pnpm test:browser --project=webkit --repeat-each=10 -g "part of the test name"`.

**Component tests** read the source of the React package and React's development build, so they need a build of the
tokens package only.

- Mount with `render` from `test/render.tsx`. It adds the provider, cleans up and waits for a dialog that starts open.
- A dialog moves focus into itself from a timer. When a step of the test opens one, expect focus inside before the next
  step.
- `commands.audit()` returns accessibility failures.
- They load the CSS as written, and all styles of Mantine. A build can rewrite a selector, and it ships only the files
  in `packages/react/dist/mantine.css`. Use the stories to check the shipped styles.
- The pages of one Firefox share the pointer, so a slow step in one file delays the others.

**A new component** has to be in these places. Two tests read the inventory and fail while one is missing.

- The table in `root.browser.test.tsx`, which checks where its attributes land.
- `test/screens.tsx`, in each state that shows a label. `localization.browser.test.tsx` renders these states with labels
  that have no letters, so any letter left on the page is a word that nobody can translate.
- `fixtures/shared/originals.tsx`, if it belongs to a feature entry.

In CSS, write one `:lang()` for each language and match the `dir` attribute. Chromium drops a whole rule with a list
inside `:lang()`, and Vite turns `:dir()` into such a list. `tests/styles.test.ts` rejects both in the built
stylesheets.

### Split long code

A file may have 500 lines, a component 250 and any other function 80. `scripts/check-workspace.mjs` measures the
packages, the Storybook application and the scripts. Blank lines, comments and inner functions count as part of a
function, but the comment above it does not. CSS files have only the first limit. Tests and fixtures have none.

Split a function where a part has a task and a name of its own. When a split would only pass the same state around, add
the function to `exceptions` in that script with a limit and the reason. The check also fails when an exception is no
longer needed, so remove it then.

### Link to files

The same script follows the relative links in every Markdown file. Each has to lead to a file or folder with the exact
case of its name, and an anchor to a heading as GitHub names it. Web addresses are not requested.

## Contributing to the Storybook catalog

Run `pnpm storybook`. It builds the packages and reads their public types. Restart it after you change a public type.
The examples in `apps/storybook/src/examples` are the code that the guide shows for copying.

Write labels and captions as short phrases. Avoid em dashes and middle dots, which `pnpm test:stories` rejects.

### Add a component

1. Add the public name to one group in [the inventory](../apps/storybook/src/catalog/inventory.json), and to its feature
   entry if it has one. Put hooks and setup functions in the guides map. Under `aliases`, list what other libraries call
   the component, which **Start here → Component index** searches.
2. Put a typed `Example` and serializable `defaults` in a file beside the story. Import the component through its public
   entry. Docs show that file as it is, so keep spies, failures and Storybook imports in the story.
3. Write the story. [Button](../apps/storybook/src/components/button.stories.tsx) is a small one.
4. Add a short snippet to [the usage examples](../scripts/catalog/usage.mjs), with the label or title of the `defaults`.
5. Update the snapshot of the public API with `pnpm test:unit -u`.

```tsx
import type { Meta } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { defaults, Example } from "./button";

export default {
  title: "Components/Actions/Button",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Button",
      Example,
      description: "Use a button to trigger an action.",
      guidance: "Describe the result with a verb.",
      alternatives: { Anchor: "the press leads to another page" },
      related: ["Anchor", "ActionIcon"],
    },
  },
} satisfies Meta;

export const Playground = { ...story("Button", Example, defaults, ["onClick"]) };
```

- Keep Playground first. Add named states by spreading Playground and its args.
- Give an interactive example a separate story with a play function that checks the keyboard, the visible result and the
  callbacks. Tag it `!dev`. Docs show one live example without playing these tests.
- When the page needs a richer example, pass it as `Example` and its file as `demoSource`.
- A usage example is type checked by itself. For a hook or a handler, give it a `setup` beside its `jsx`, and list type
  imports under `types`. Icons come from `@phosphor-icons/react` with `weight="bold"`. Add their names to `icons` in
  that file.
- Do not add a second provider. When a story needs other options, set its `provider` parameter to a component that takes
  the same props, as **Foundations → Theme** does.
- Photos are in `apps/storybook/public/photos`, outside the packages. Address them as `./photos/name.webp`. Before you
  add one, crop it, resize it, remove its metadata and compress it. Then list its source and license in
  [the credits](../apps/storybook/public/photos/CREDITS.md).

### Add an icon to the library

The packages draw their own icons and depend on no icon package.

1. Add Phosphor's file name, which ends in the weight, to the list in `scripts/build-icons.mjs`. Use the bold weight.
2. Run `node scripts/build-icons.mjs`. It writes a component for each name to `packages/react/src/icons/phosphor.ts`.
   The workspace check fails when the two differ.
3. Import the component from there. It is 1em wide unless it gets a `size`, and hidden from assistive technology.

### Add a part or prop

A flat part such as `TabsTab` goes under `parts.Tabs`, and a nested one such as `Menu.Search` under `nested.Menu`.

1. Add the exported name there.
2. Add a story to the module of the parent, with the exact public name and the tag `!dev`. Pass the editable props to
   the part. In [Tabs](../apps/storybook/src/components/tabs.stories.tsx), the tab sits beside another tab and a pair of
   panels.
3. Say in a sentence under `placement` where the part goes and what it needs around it. The build stops when a part has
   none. Docs show it under **Composition**.

A new prop needs no entry. The compiler reads its name, type, choices, comment and default from the built declarations,
for the API table and the Controls alike. Rebuild, find the prop in Docs, change it in Playground and reset.

- Document its default with `@default` on the public declaration, and set an initial example value when useful.
- A default from `packages/react/src/theme` replaces the one of Mantine. Docs call it an Aquarelle default.
- The catalog knows whether this package, Mantine or React declares a prop. It leaves out functions and props that
  applications cannot pass.
- For a new polymorphic export, name its default HTML element in `scripts/catalog/extract.mjs`.

### Decide on a prop of Mantine

Ask whether an application needs the prop to work, or only to look different from Aquarelle. Behavior, meaning, size steps
and the variants of the design stay. Everything else goes into the lists at the top of
`packages/react/src/components/props.ts`, which hold for every component at once.

- Type a component with `StrictProps`, or with `LayoutProps` if it is a building block that takes all style props. The
  second argument adds back what it takes in the terms of the design. `Toned` and `Colored` are the two kinds of `color`.
- `Strict` turns Mantine's component into ours without any code, and so do its parts, such as `Card.Section`. List the
  parts with a `color` of their own.
- Add a component with a `color` to `packages/react/test/color-names.browser.test.tsx`, which shows it in every tone and
  accent.
- Show a removed prop in `fixtures/shared/props.tsx` when it is of a new kind.

`tests/__snapshots__/props/mantine.txt` lists what each component takes from Mantine. An update that adds a prop fails that
test, so decide on it there. The test also stops a type that allows any color, corner, shadow or movement.

### Describe props and pages

`tests/public-props.test.ts` fails when a property that this package adds has no description. It follows the public types
into labels, list items, choices, arguments and results, and into types such as `Promise` and `Partial`.

- An optional switch, number or choice of words needs a `@default`, which you read from the code. Only the half of a pair
  that the application owns has none, such as `value` beside `defaultValue`. Other defaults are worth naming too.
- Write `@default undefined` when leaving the property out is a state of its own, and describe that state.
- The keys of a `Record` cannot have a comment. Describe them on the property that holds it and exclude them by name in
  that test, or write out the object with a comment for each member.

Docs list the accepted values below a type that does not spell them out. A type of this package links to its definition
under **Types**, with its members and the entry that exports it. A choice between objects has a table for each shape.
`scripts/catalog/types.mjs` reads these from the built declarations and follows the names in them. The build stops when
it finds no definition.

The `catalog` parameters of a story hold the words of its page. `pnpm test:stories` stops when two pages share a
description or the same guidance.

| Parameter       | What it says                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `guidance`      | How to use the component in an application                                                           |
| `accessibility` | Names, keys and focus                                                                                |
| `tryIt`         | What to do with the example. It appears beside it                                                    |
| `alternatives`  | Look-alikes, each with a condition that completes "Use something else when"                          |
| `pair`          | What to `do` and what to `avoid`, for a common component                                             |
| `workflow`      | A complete task that shows the component                                                             |
| `Gallery`       | `gallery(…)` with the variants or sizes that Aquarelle recommends, without `transparent` and `white` |

Patterns such as Choosing an input start with a table of tasks. Add a new component to `catalog/decisions.tsx` when people
could take it for one of those.

A unit test compares the public API with files in `tests/__snapshots__`. `api.test.ts.snap` lists the exported names.
`props/` has a file for each entry, with the props, labels and data types that this package declares, and
`mantine.txt` with the names of those that come from Mantine. Props inherited from React are left out. The files hold
names and types, not comments or defaults. After building, update them with `pnpm test:unit -u` and review the
difference like code. A removed or renamed line breaks applications, so it needs a changeset. The catalog and this
test share `scripts/public-props.mjs`.

A section marked `not exported` describes a type that a public one names but applications cannot import. A `without`
line lists props that the Mantine component of the same name has and this package removes, so a new name there also
breaks applications. Style props are only counted. An empty section means that the type adds and removes nothing. The
files do not list the native attributes, such as `className`, that Aquarelle's own components accept. Check changes to
`RootProps` in the source.

Docs and Playground sort props into the same groups by who declares them. The first group, Props, holds what this package
or the Mantine component declares, a short list of native attributes for inputs, buttons and links, and everything that the
example sets or logs. Docs start it with the required props, and Playground with the arguments of the example. Both keep
the order of the example, so list the most useful ones first in `defaults`. Docs keep the other groups closed. Playground
leaves them out, except for the events it logs and what a named state sets. `groupsFor` in `catalog/props.ts` has the
rules and the native attributes.

- `catalog/controls.ts` picks an editor from the type. It offers one only for values that every component can render when
  they are empty. These are switches, numbers, text, literal choices, responsive values and style objects. Lists and other
  objects need a value in the example. Anything else stays in code, with a reason in Playground and Docs.
- Pass a preset to `story()` for what the types cannot say. `controls` replaces an editor, `adapt` turns the edited
  arguments into props, and `observe` names props that an event must not overwrite. FileInput offers sample files, and
  DataTable separates local rows from external results. Keep it in the story of the component.
- Use the paired value and callback mapping for controlled args. A change to a local default remounts the example.
  Component callbacks log to Actions. Declare relevant native events explicitly to avoid logging every DOM event.
- Use JSON for responsive values, style objects and the dataAttributes map. The latter takes keys like
  `data-station`. Box demonstrates both element choices and a custom React root.
- `pnpm test:stories` gives each control of every Playground its empty value and fails when an example breaks. Try the
  other values yourself before adding an editor.

### Edit a guide

The guides under **Start here** show the Markdown files of this repository. Edit the file. When it links to another file
for the first time, add that page to `apps/storybook/src/project-guide.tsx`. Without an entry the page shows the path.

### Navigation and verification

- Parts and stories with a play function carry the tag `!dev`. It keeps them out of the sidebar and search, while tests
  visit them and their addresses work.
- `.storybook/main.ts` sorts the sidebar. Groups follow the inventory, components the alphabet and stories their file.
- To move a component to another group, change its title, its place in the inventory and `moved` in `catalog/links.ts`.
  Set `id` to its previous one, so that saved links work.

`pnpm test:stories` visits every Docs page in narrow RTL and every story in both schemes. It checks accessibility,
links, overflow, the colors of Mantine that no role replaced and the
[space inside each box](TYPOGRAPHY.md#space-inside-a-box). It also compares the sidebar with the inventory. See
[the review checklist](CODE-REVIEW.md) before you commit.

### The manager addon

Storybook 11.1 acknowledges a changed argument only after rendering. After a fast reset, both replies can report the
default, and an editor keeps the last change. The [manager addon](../apps/storybook/.storybook/manager.ts) works around
this.

- It records an edit at once and tracks requests until the preview replies.
- It falls back to the story's initial arguments when the development server sends none. Values from a saved URL win.
- It mounts a story again that threw an error, after the next edit or reset.

Keep the tests for an immediate reset in [the catalog suite](../tests/browser/catalog.spec.ts) free of waits. When you
upgrade Storybook, run them without the addon first, and remove it once they pass. Storybook marks the `setAddonState`
that it uses as deprecated.

## Compatibility matrix

| What              | Tested                                                                  |
| ----------------- | ----------------------------------------------------------------------- |
| Node for building | 24.15 or later in 24.x, and 26.x                                        |
| React             | 19.2 to 19.x, with the same version of React DOM                        |
| Browsers          | The Chromium, Firefox and WebKit of Playwright                          |
| Consumers         | Vite with pnpm and Next.js with npm. `REVERSE_MANAGERS=1` swaps the two |

The integration guide lists the [supported browsers](INTEGRATION.md#browser-support), the CSS that they need and what
some lack. `packages/react/test/browser-support.browser.test.tsx` checks both lists. Change them together, for example
when a stylesheet uses a new function. Check real browsers and assistive technology by hand before a release.

### Packed consumers

`pnpm test:package` packs the four libraries and installs them into empty projects, which needs network access. It
checks manifests, licenses, exports and types, and then runs the applications.

- The minimal app uses only the React package, with the earliest React that we support. It covers RTL, server rendering,
  text typed before hydration and custom themes.
- The Vite app covers local fonts and the sizes below.
- The Next.js app covers the App Router, a nonce for each request and the appearance before hydration.
  `scripts/check-lifecycle.mjs` follows its pages while React takes over. The page at `/controlled` shows every
  component of this package once and fails on a hydration error.
- A production build does not report attributes that differ. `packages/react/test/root.browser.test.tsx` hydrates the
  same components with React's development build.
- Name one consumer to narrow the work. `KEEP_FIXTURE=1` keeps its folder for inspection. Remove it afterwards.

### Dependencies

Check the license, the install scripts and the release dates of a new version and of what it brings along. A weekly
workflow runs `pnpm audit`. Run it after you change a dependency.

New versions wait fourteen days before the workspace or a packed consumer test installs them. External applications
choose their own policy. Keep development and Storybook dependencies at exact, stable versions eligible under the
waiting period. For an urgent fix, list the package and version under `minimumReleaseAgeExclude` in
`pnpm-workspace.yaml` and explain why in the commit. The npm consumer test needs npm 11.18 or later for that.
Remove the exception once the version is fourteen days old.

| Package                                                                       | Used by           | Notes                                               |
| ----------------------------------------------------------------------------- | ----------------- | --------------------------------------------------- |
| `@phosphor-icons/core` 2.1.1                                                  | The build         | MIT. The React package includes its license         |
| `@phosphor-icons/react` 2.1.10                                                | Storybook only    | MIT, no other packages                              |
| `react-markdown`, `remark-gfm`                                                | Storybook only    | For Formatted replies. No package may import them   |
| `@shikijs/primitive`, `@shikijs/engine-javascript` and `@shikijs/langs` 4.8.2 | The React package | MIT, twelve packages in all. Keep one exact version |

None of them has install scripts.

The three from Shiki color code. Their engine turns the patterns of a language into regular expressions of the browser,
without WebAssembly or `eval`. Two alternatives were measured and rejected.

- highlight.js is a fifth of the size, but ends a JSX tag at the arrow of `onClick={() => ...}`.
- `@shikijs/langs-precompiled` starts faster, but reads HTML, Python and Rust wrongly at 4.8.2.

When you update them, run the samples in `packages/react/test/code-samples.ts` and look at **Components → Code →
CodeBlock → Languages**.

## Visual and size review

`pnpm test:visual` compares reference screens in both schemes inside one pinned Linux image, so that every host renders
the same pixels. It needs Docker and is not part of `pnpm verify`.

1. Build the stories, and run it for every change that can affect appearance.
2. Look at the actual, expected and diff files in `test-results`. Never accept a difference by its size.
3. Update only the images you looked at, with `--grep` and `--update-snapshots=all`. Commit them with the change that
   caused them.

`tests/visual/visual.spec.ts` lists the screens. Chromium renders them all. Firefox and WebKit render the group for
every engine, where browsers draw native parts differently. Use `--project=webkit` for one engine. Move a screen into
that group only when three runs in a row match in all three.

The `visual` job in `.github/workflows/ci.yml` makes the same comparison on an arm64 runner.

Chromium also simulates forced colors, which does not replace a look at Windows.

### Measure the sizes

```sh
pnpm build
pnpm test:package vite
```

The second command prints the gzip bytes of the packed packages. It stops at the first size above its limit, so the
sizes after that are missing until it fits. `fixtures/vite/size.mjs` holds the limits. Copy the printed sizes into the
tables below.

| Printed line                    | Goes into                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `Button app`                    | `minimal` is the button app, and `delta` is what Aquarelle adds                      |
| `Full fixture`                  | Larger fixture                                                                       |
| `On demand`                     | `library` is the highlighter, and the first language is the largest                  |
| `Optional`, once for each entry | The row of that entry, and `dates` in the row below `forms`. `later` is the calendar |
| `All feature styles`            | `features.css`                                                                       |

The button app is a single button with its provider. The check builds it with this package and with Mantine alone, and
both load the same Mantine styles, so the difference is what Aquarelle adds. It fails when a workflow module or a
highlighter gets into the button app.

| Measure            | JS size | JS limit | CSS size | CSS limit |
| ------------------ | ------- | -------- | -------- | --------- |
| Button app         | 94,084  | 110,000  | 35,845   | 36,500    |
| Added by Aquarelle | 11,843  | 12,000   | 7,468    | 7,500     |
| Larger fixture     | 171,319 | 172,000  | 45,684   | 46,400    |

Files that load on demand do not count here. The highlighter for code has limits of its own.

| On demand                   | JS size | JS limit |
| --------------------------- | ------- | -------- |
| Highlighter, once           | 40,117  | 44,000   |
| Largest language, with Ruby | 189,345 | 200,000  |

The Ruby grammar can contain twelve other languages, and brings them along. Most languages are below 17,000 bytes. The
check prints them all.

The fixture then adds each optional entry to the button app in turn, with all its exports and only its own styles.

| Entry          | JS size | JS limit | CSS size | CSS limit |
| -------------- | ------- | -------- | -------- | --------- |
| `chat`         | 21,983  | 22,000   | 1,987    | 2,000     |
| `code`         | 8,622   | 14,000   | 625      | 700       |
| `data`         | 12,708  | 17,000   | 710      | 900       |
| `editorial`    | 3,117   | 5,000    | 517      | 600       |
| `feedback`     | 21,275  | 32,000   | 585      | 800       |
| `forms`        | 22,062  | 25,000   | 862      | 900       |
| Dates in it    |         |          | 867      | 1,000     |
| `motion`       | 850     | 5,000    | 510      | 750       |
| `workspace`    | 24,954  | 35,000   | 744      | 1,000     |
| `features.css` |         |          | 7,022    | 7,300     |

The JS sizes count what a page loads at first. The calendar of DateField and DateRange comes in a file of its own when a
reader reaches for it. That is 20,278 bytes with a limit of 22,000, most of it for placing the panel. An application that
already uses Popover, Menu or Select loads 3,100. The check fails when another entry starts to load something later.

Measure again after a change that adds CSS or exports, and update the tables with it. The limits follow four rules.

- Each entry has its own CSS limit, so parallel changes cannot use the same room twice.
- The parts of `features.css` compress better together than alone, 6,989 bytes instead of 7,372. Its limit is lower than
  the sum of the others, so changes that use most of the room of several entries can pass alone and fail once merged.
- The button app loads 28,377 bytes of Mantine styles, which leaves room for a few further exports. The limit of the
  larger fixture also covers about 2,800 bytes for prose and font declarations.
- The larger fixture uses every entry, so its JS limit is the first to notice growth in several places at once.

Chat and the styles that Aquarelle adds to the button app are close to their limits. Save some bytes there before you add
a rule.

The styles that every application loads hold more than colors. They give controls their size on touch, their states in
forced colors and in print, and their motion. Rules that only one feature needs belong in the sheet of that feature.
A value that only one component needs can travel with that component as a variable on its element, as the sizes of a
Stepper do, when a file below `state` or `patterns` wraps it. Pages without the component then do not load it. The theme
is part of every page, so what moves there counts against the JS limit instead.

Raise a limit in a commit of its own, with the new sizes and the reason. Entries share dependencies, so their JS sizes
do not add up. Fonts are measured by their network requests, and the tools of Storybook are outside these library
budgets.
