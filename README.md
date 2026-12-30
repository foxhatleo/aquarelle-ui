# Aquarelle

An accessible React design system for reading, writing and working with information. Aquarelle combines warm
surfaces, precise typography and twelve accent palettes with Mantine's component model.

[Explore the components in Storybook](https://aquarelle.leoliang.com/) or [read the setup guide](docs/INTEGRATION.md).

| Package                                   | Purpose                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| [`@aquarelle-ui/react`](packages/react)   | Provider, primitives, hooks, patterns, styles and server appearance setup |
| [`@aquarelle-ui/tokens`](packages/tokens) | Typed scales, contrast checks and standalone CSS                          |
| [`@aquarelle-ui/prose`](packages/prose)   | Optional article styles for semantic HTML                                 |
| [`@aquarelle-ui/fonts`](packages/fonts)   | Optional variable fonts for local hosting                                 |

## Start with React

Use the React package with React and React DOM 19.2 or later in the 19.x line. Your application imports Aquarelle
directly. It manages its own compatible Mantine dependencies. Choose one provider per document.

```sh
npm install @aquarelle-ui/react
```

```tsx
import "@aquarelle-ui/react/styles.css";
import { AquarelleProvider, Button, Group } from "@aquarelle-ui/react";

export function App() {
  return (
    <AquarelleProvider accent="rose" defaultAppearance="system">
      <Group>
        <Button variant="default">Cancel</Button>
        <Button>Save changes</Button>
      </Group>
    </AquarelleProvider>
  );
}
```

See [Integration](docs/INTEGRATION.md) for setup, [browser support](docs/INTEGRATION.md#browser-support) and migration.
[Server rendering](docs/server-rendering.md) covers Next.js and [Customization](docs/customization.md) covers themes,
props and translations. The [field guide](apps/storybook) uses working examples as its source code.

## Workflows

Build a [streaming conversation, review screen or application workspace](docs/WORKFLOWS.md) from optional
React entries. The same guide covers transitions, feedback, tables, forms and editorial tools, and
[building a conversation](docs/CONVERSATION.md) has the details of a chat. Import
`@aquarelle-ui/react/features.css` once after the base stylesheet. See [state ownership](docs/STATE.md)
for integrating an existing application store.

## Development

Use Node 26 LTS and the exact pnpm version pinned in `package.json`. Node 24.15+ in the 24.x line is also tested.
From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium firefox webkit
pnpm verify
pnpm storybook
```

Open [the local field guide](http://127.0.0.1:6006/) to inspect tokens, try controls and review complete tasks.
See [development](docs/DEVELOPMENT.md) for tool versions and test coverage.

## Project guide

- [Design principles](DESIGN.md), [typography](docs/TYPOGRAPHY.md) and [accessibility](docs/ACCESSIBILITY.md)
- [Architecture](docs/ARCHITECTURE.md), [contributing](CONTRIBUTING.md) and [conduct](CODE_OF_CONDUCT.md)
- [Release preparation](docs/RELEASING.md), [changes](CHANGELOG.md) and [security](SECURITY.md)

Code and original illustrations are [MIT licensed](LICENSE). The optional fonts retain their original
[SIL Open Font License notices](packages/fonts/README.md). The icons are from [Phosphor](https://phosphoricons.com), also
under the MIT License, and the React package includes its notice. The photos in the examples are in the public domain
(CC0), and [their credits](apps/storybook/public/photos/CREDITS.md) list each source. No package contains them.
In Storybook, **Getting started → Licenses and security** links to `notices/third-party.txt`. Keep that file and
`type/licenses/` with the hosted build.

## Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
