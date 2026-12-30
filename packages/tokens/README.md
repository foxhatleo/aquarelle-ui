# @aquarelle-ui/tokens

Use typed design values in JavaScript or apply the standalone stylesheet to a plain document.

```sh
npm install @aquarelle-ui/tokens
```

Import the stylesheet once in your application entry point and add `aq-theme` to the region you want to style.

```js
import "@aquarelle-ui/tokens/styles.css";
```

```html
<main class="aq-theme" data-accent="rose" data-appearance="dark">
  <h1>Night survey</h1>
</main>
```

Each region can have its own accent and scheme. Omit `data-accent` for Aqua and `data-appearance` for the system
scheme. Paper always gets the light scheme.

If you use `AquarelleProvider`, skip the standalone stylesheet and the `aq-theme` class. The provider supplies the
colors, shadows, fonts and corners. The React stylesheet `@aquarelle-ui/react/styles.css` imports the fixed sizes and
stacking levels from `@aquarelle-ui/tokens/foundations.css`.

Use `var(--aq-z-app)` for a positioned page header below dialogs. In JavaScript, import `zIndex` from
`@aquarelle-ui/tokens` for the matching numbers. The levels are `app`, `modal`, `popover`, `overlay` and `skip`.
`zIndex.step` is the minimum distance between dialogs. See **Foundations → Depth and z-index** in Storybook.

Use `semanticColors("aqua", "light")` to inspect a scheme and `contrast(foreground, background)` for opaque six-digit
sRGB hex colors. Custom ramps have ten steps, light to dark. The automatic check covers primary interactions. Verify
any combinations you introduce against the backgrounds where they will appear.

## Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
