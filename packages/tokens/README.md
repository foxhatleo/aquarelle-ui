# @aquarelle-ui/tokens

Use typed design values in JavaScript or apply the standalone stylesheet to a plain document.

```sh
npm install @aquarelle-ui/tokens
```

```html
<main class="aq-theme" data-accent="rose" data-appearance="dark">
  <h1>Night survey</h1>
</main>
```

Import `@aquarelle-ui/tokens/styles.css` in your CSS build. Leave off the attributes for Aqua and the system scheme.
Every scope selects its own scheme and accent. Paper always gets the light scheme. A React app needs neither the class
nor this file. There the provider supplies the colors, shadows, fonts and corners, and `@aquarelle-ui/react/styles.css`
supplies the fixed sizes and stacking levels. It imports those from `@aquarelle-ui/tokens/foundations.css`.

Use `var(--aq-z-app)` for a positioned page header below dialogs. In JavaScript, import `zIndex` from
`@aquarelle-ui/tokens` for the matching numbers. The levels are `app`, `modal`, `popover`, `overlay` and `skip`.
`zIndex.step` is the minimum distance between dialogs. See **Foundations → Depth and z-index** in Storybook.

Use `semanticColors("aqua", "light")` to inspect a scheme and `contrast(foreground, background)` for opaque six-digit
sRGB hex colors. Custom ramps have ten steps, light to dark. The automatic check covers primary interactions. Verify
any combinations you introduce against the backgrounds where they will appear.

## Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
