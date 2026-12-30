# @aquarelle-ui/prose

## 0.1.1

The standalone example now installs the theme tokens and shows how to load the styles and mark up an article.
Apps using AquarelleProvider can skip the separate theme setup.
The package homepage now links to [Storybook](https://aquarelle.leoliang.com/).

## 0.1.0

First release of article styles for semantic HTML. Load `@aquarelle-ui/prose/styles.css` after the React or standalone
theme and add `class="aq-prose"` to an article. The styles require browser support for CSS `@scope`.

- Headings, lists, quotations, figures, tables and code share a reading rhythm. Set `lang` for Chinese, Japanese
  and Korean typography and `dir` when the reading direction changes.
- Embedded components keep their own styles. Use `class="aq-not-prose"` to exclude a section of native HTML.
- Print styles show closed disclosures, expand scroll regions and include external link addresses.

The package supplies CSS only. Sanitize untrusted HTML before rendering it.
