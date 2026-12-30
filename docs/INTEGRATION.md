# Integration

Install the React package, load its styles and put one `AquarelleProvider` around the application.

## Install the packages

Start with `@aquarelle-ui/react`. It works with matching versions of React and React DOM, from 19.2 in the 19.x line.

```sh
npm install @aquarelle-ui/react
```

To test a local build, choose the setup that fits your application.

- **In this workspace**, run `pnpm add --workspace @aquarelle-ui/react` in the folder of your application.
- **Elsewhere**, run `pnpm test:package minimal` here, which leaves tarballs in `.cache/packs-minimal`. Install the
  React one and add an `overrides` entry that points `@aquarelle-ui/tokens` to its own.

The packages contain ES modules only. On Node 24.15 or later, a CommonJS configuration file can still `require` them.

## Load the styles

Import only what you use, once, with your own CSS last.

```ts
import "@aquarelle-ui/fonts/styles.css"; // Typefaces to host yourself
import "@aquarelle-ui/react/styles.css";
import "@aquarelle-ui/react/features.css"; // Feature entries, such as @aquarelle-ui/react/code
import "@aquarelle-ui/prose/styles.css"; // Articles
import "./application.css";
```

- Keep your CSS outside cascade layers, so that it wins over these files.
- The React stylesheet already contains the Mantine styles that its components need.
- Without React, load `@aquarelle-ui/tokens/styles.css` and give a region the class `aq-theme`.

## Add the provider

Wrap the application once, at the root.

```tsx
import { AquarelleProvider } from "@aquarelle-ui/react";

<AquarelleProvider>
  <App />
</AquarelleProvider>;
```

- [Server rendering](server-rendering.md) covers Next.js layouts, content security policies and code highlighting.
- [Customization](customization.md) covers themes, component props, icons, translations and additional Mantine components.

## Avoid a light flash

For a browser-only app, put this in the head of `index.html` before the stylesheets. It applies the saved or system
scheme before React mounts.

```html
<meta name="color-scheme" content="light dark" />
<script>
  (() => {
    let c = "auto";
    try {
      const s = window.localStorage.getItem("aquarelle-appearance");
      if (/^(light|dark|auto)$/.test(s)) c = s;
    } catch {}
    if (c === "auto") c = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.setAttribute("data-mantine-color-scheme", c);
  })();
</script>
```

This copy matches the default appearance. For another one, print the script with the same option as the provider.

```sh
node -p 'require("@aquarelle-ui/react/ssr").appearanceScript({ defaultAppearance: "dark" })'
```

- If your content security policy lists a hash of the script, compute it from the HTML you ship. Build tools change the
  text.
- If you replace `bg` or `text` in the provider's `colors`, repeat them in your stylesheet for the first paint.

```css
:root[data-mantine-color-scheme="dark"] {
  --mantine-color-body: #10161d;
  --mantine-color-text: #e6e8ee;
}
```

## Browser support

Aquarelle supports the latest two stable releases of Chrome, Edge, Firefox and Safari, including Safari on iOS and
Chrome on Android. The styles need all of these features, and there are no fallbacks for older browsers:

- cascade layers, nested rules, `@scope`, `@property` and `@starting-style`
- custom properties, logical properties, `transition-behavior`, and `translate` and `scale` as properties
- `:has()`, `:is()`, `:where()` and `::details-content`
- `light-dark()`, `color-mix()` and `round()`
- masks, `clip-path` and `overflow: clip`
- container queries and the units `dvh` and `lh`

Your CSS pipeline has to keep them. Some supported browsers lack a refinement.

| Feature               | Missing in | What readers see                                                    |
| --------------------- | ---------- | ------------------------------------------------------------------- |
| `text-wrap: pretty`   | Firefox    | The last line of a quotation in `.aq-prose` can hold a single word. |
| `forced-color-adjust` | Safari     | No difference, because Safari has no forced colors mode.            |
| `orphans`, `widows`   | Firefox    | A printed page can start or end with a single line of a paragraph.  |

A test checks both lists in Chromium, Firefox and WebKit. See [development](DEVELOPMENT.md#compatibility-matrix) for it
and for the tested versions of Node and React.

## Migration and troubleshooting

Move one complete route at a time. **Upgrades** in the guide has more on versions.

1. Record the old screen's type, keyboard path, direction, dialogs and loading states.
2. Replace the root provider and stylesheet together, then change imports to our named exports.
3. Test a production build with a saved appearance and without local fonts. Compare screenshots and keyboard behavior
   before you move the next route.

When something looks wrong:

- **Colors flash.** Check the place and nonce of the script, or add the [script for browser-only
  applications](#avoid-a-light-flash).
- **Styles are missing.** Check the import order, whether the bundler dropped a stylesheet as unused, and whether your
  own `classNames` in `extendTheme` replaced a default.
- **The accent is wrong.** Look for a second provider and check `--aq-accent` on the `html` element.
- **A hook or a provider is not found.** Look for a second copy of React or Mantine with `pnpm why`.
