# @aquarelle-ui/tokens

## 0.1.1

The standalone example now shows where to import the stylesheet and how to apply the theme to a region of the page.
The package homepage now links to [Storybook](https://aquarelle.leoliang.com/).

## 0.1.0

First release of the design values shared by React and standalone pages.

- Choose from twelve accents and light or dark schemes. Use `semanticColors` to inspect a scheme and `contrast`
  to compare two opaque sRGB colors.
- Use the same typography, spacing, control sizes, focus rings and motion values in JavaScript and CSS.
- Place custom elements on the shared stacking scale. For a fixed header, use `zIndex.app` in JavaScript or
  `var(--aq-z-app)` in CSS. The scale also covers dialogs, popovers, overlays and skip links.

For a standalone page, import `@aquarelle-ui/tokens/styles.css` and add `class="aq-theme"` to the container.
Set `data-accent` and `data-appearance` on that container to override the defaults. The React stylesheet already
loads the foundations it needs.
