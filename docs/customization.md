# Customization

## Appearance

The theme is Aqua and follows the system until the reader chooses. `useAquarelle()` returns the current `appearance` and
two functions.

- `setAppearance` saves a choice in the browser and updates other open tabs.
- `resetAppearance` forgets it and returns to `defaultAppearance`.
- To store the choice yourself, pass `appearance` and `onAppearanceChange`. A saved one is then ignored.

Set the accent, corners, fonts and single colors on the provider, as **Foundations → Theme** in the guide shows.

- Keep the objects you pass outside the component, or memoize them.
- The provider throws an error when a replaced color is too faint in a pair that the components use. Check any other
  combination yourself.
- **Use one provider for the whole document.** Several React themes on one page are not supported. A region of plain
  HTML can have its own with `aq-theme`, `data-appearance` and `data-accent`.
- Pages always print in light. Put your own dark rules in `@media screen`.

## Change shared sizes in CSS

Your CSS can replace control heights (`--aq-control-*`), the padding of buttons (`--aq-control-padding-*`) and measures
(`--aq-measure-*`, `--aq-reading-measure`) on the root. Limit a smaller height to the mouse, because fingers need at least
`--aq-control-md`.

```css
@media (pointer: fine) {
  :root {
    --aq-control-sm: 2rem;
  }
}
```

Set colors, fonts and `radius` on the provider, whose variables can override your CSS. Do not change the variables for
spacing, type sizes and line heights, because Mantine's own rules do not read them.

## What a component takes

An application decides what a component does, how large it is and where it stands. The design decides how it looks.

- **Every component** takes `className` and `style`, margins, width and height, position, `flex`, `display` and the props
  that hide it, such as `hiddenFrom`. So `mt="md"` works on a Button, and `p`, `fz` and `bg` do not.
- **The building blocks** take all style props. They are Box, Stack, Group, Flex, Grid, SimpleGrid, Center, Container,
  AspectRatio, Paper, Card.Section, Text, Title, Anchor, List and UnstyledButton.
- **No component** takes a corner, shadow, gradient, arrow, stripe or time of its own. Set `radius` on the provider. Only
  Paper has a `shadow`, for a surface that lies over others.
- `styles`, `vars`, `unstyled`, `attributes` and `mod` belong to Mantine and are not available.

TypeScript reports the rest. For something special, reach for CSS.

```tsx
<Button className="launch">Send survey</Button>
<TextInput label="Station ID" classNames={{ input: "aq-identifier" }} />
```

`className` and `style` go to the outer element. `classNames` reaches a part inside, such as the input of a field or the
body of a dialog. To give a panel more room, put a `Box` with a `p` in it.

## Colors

A color is a name. CSS colors, hex values and names such as `red` do not compile, because nothing checks that they stay
readable in both schemes.

| Names                                                           | Where                                                                                                                            |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `neutral`, `info`, `success`, `warning` and `danger`            | `color` on Button, ActionIcon, Menu.Item and Alert                                                                               |
| These and the twelve accents, such as `aqua`, `rose` and `jade` | `color` on Badge, Avatar, Indicator, Loader, Progress, RingProgress, Slider, Stepper, Timeline, Checkbox, Radio, Switch and Chip |
| The names above, `text`, `text-muted`, `accent` and `on-accent` | `c` on a building block                                                                                                          |
| `bg`, `surface`, `surface-raised`, `accent-subtle`, `danger-bg` | `bg` on a building block                                                                                                         |
| `border`, `border-control`, `danger-border`                     | `bd`, as in `bd="1px solid border"`                                                                                              |

```tsx
<Button color="danger" variant="light">Delete draft</Button>
<Badge color="jade" variant="light">Salt marsh</Badge>
<RingProgress sections={[{ value: 45 }, { value: 32, color: "jade" }]} />
<Text c="text-muted">Updated at 09:40</Text>
```

- Leave out `color` to follow the accent of the provider. Tabs, Pagination, NavLink and SegmentedControl always do.
- A status color says how something is. An accent only tells categories apart, so name the category in words too.
- An Alert without a `color` uses the information tone, not the accent. With a tone it shows a mark, which `icon`
  replaces and `icon={null}` removes. An icon of your own without a width gets 20px, and a wider one shrinks to that.
- An Avatar with `color="initials"` picks an accent from its `name`.
- The values of a ColorInput are data, so any color works there.
- To type a prop of your own, import `Tone`, `Accent`, `TextColor`, `SurfaceColor` or `LineColor`.

## Icons

The components bring their own icons, drawn from [Phosphor](https://phosphoricons.com) in the bold weight. They are not
exported. For yours, install any set you like. `@phosphor-icons/react` with `weight="bold"` matches.

```tsx
import { ActionIcon, Button } from "@aquarelle-ui/react";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";

<ActionIcon aria-label="Delete station" color="danger" variant="subtle">
  <TrashIcon weight="bold" />
</ActionIcon>
<Button leftSection={<PlusIcon weight="bold" size={16} aria-hidden />}>Add station</Button>
```

- Leave out the size in an ActionIcon. An icon of 1em, which is Phosphor's default, fits the button. For a set with a
  fixed default, pass `size="1em"`. [Typography](TYPOGRAPHY.md#control-sizes) lists the sizes.
- Beside words of 14px, pass 16px. An Alert makes its icon 20px wide by itself.
- Give a button that shows only an icon an `aria-label` that says what it does. Keep the name of a toggle the same and
  report its state with `aria-pressed`. A tooltip helps people who see the icon, but does not replace the name.
- For a button that closes something, use CloseButton. It is a subtle neutral ActionIcon with a cross.

## Language

Set `lang` on the document and `locale` on the provider, and translate the built-in labels there once.

```tsx
<AquarelleProvider
  locale="fr"
  labels={{ close: "Fermer", dataTable: { next: "Suivant", count: (n) => `${n} résultats` } }}
>
  {children}
</AquarelleProvider>
```

- `locale` decides how tables sort, how they treat upper and lower case, and the order of day, month and year in a date
  field. It defaults to `en`, which puts the month first. Use `en-GB` for British dates.
- `labels` has an entry for each component. CodeTabs, DiffViewer and the code in Chat use `codeBlock`.
- A label on a component wins, and a missing one falls back to English. End a translation with
  `satisfies CompleteLabels` to have TypeScript report what it lacks.
- In right-to-left text, put a formatted number, date or code into a `bdi` element, so that its sign stays in place.

**Workflows → Localized records** in the guide shows one screen in German, Arabic and Japanese.

## Colors in code

Name the `language` of a CodeBlock, of a file in CodeTabs or of a code part in Chat.

```tsx
<CodeBlock language="TSX" filename="station-list.tsx" source={source} />
```

| Language                         | Other names                                    |
| -------------------------------- | ---------------------------------------------- |
| HTML, XML, CSS                   | `htm`, `svg`, `xsl`, `xsd`                     |
| JavaScript, JSX, TypeScript, TSX | `js`, `mjs`, `cjs`, `ts`, `mts`, `cts`         |
| JSON, YAML, Markdown, SQL, Bash  | `jsonc`, `yml`, `md`, `sh`, `shell`, `zsh`     |
| Java, Kotlin, Swift, Go, Rust    | `kt`, `kts`, `golang`, `rs`                    |
| Python, Ruby, PHP                | `py`, `python3`, `rb`                          |
| C, C++, C#                       | `h`, `cc`, `cxx`, `cpp`, `hpp`, `cs`, `csharp` |

- Upper and lower case are the same. Any other name, or none, leaves the code plain. Nothing guesses the language.
- **The highlighter loads when a page first shows such code**, from your own server. It takes about 40 kB. Most languages
  add less than 20 kB, but HTML adds 40, C++ 66, PHP 83 and Ruby 189, because they can contain other languages.
- Readers can use the code before that, and nothing moves when its colors arrive. After a failed download it stays plain,
  and `console.error` says so once.
- More than 50,000 characters, about 1,200 lines, stay plain. So does a single line of 2,000 characters.
- `highlight={false}` keeps one block plain. DiffViewer and LogViewer have colors of their own.
- `tokens` from another highlighter win. They have to add up to the exact source, or the code stays plain.
- The provider's `colors` can replace each `code-` role.
- A content security policy needs no `unsafe-eval`.

For precomputed tokens, see [Server rendering](server-rendering.md#highlight-code-on-the-server).

## Using a Mantine component we do not export

Look for an export first. `InputWrapper` and `Input` build custom fields, and `Combobox` builds custom pickers. For
anything else, install `@mantine/core` at the version that the first command prints.

```sh
node -p "require('@aquarelle-ui/react/package.json').dependencies['@mantine/core']"
pnpm add --save-exact @mantine/core@9.9.1
pnpm why @mantine/core
```

Then import the component and its `.layer.css` file, after ours. The plain `.css` file would override our styles.

```tsx
import "@aquarelle-ui/react/styles.css";
import "@mantine/core/styles/Mark.layer.css";
import { Mark } from "@mantine/core";
```

- **Keep one copy of Mantine.** A second one fails with "MantineProvider was not found in component tree". If `pnpm why`
  lists two versions, add `overrides` for `@mantine/core` and `@mantine/hooks`.
- Change the version together with `@aquarelle-ui/react`, and keep `AquarelleProvider` as the only provider.
- These components know our color names but have no Aquarelle defaults, and their types still allow everything that
  Mantine does. Check their contrast, names and focus.
- If TypeScript cannot find the types of a stylesheet, add `declare module "@mantine/core/styles/*";` to a declaration
  file.

Mantine's documentation lists the styles a component needs. When you are unsure, load these two files instead of
`@aquarelle-ui/react/styles.css`.

```tsx
import "@mantine/core/styles.layer.css";
import "@aquarelle-ui/react/theme.css";
```
