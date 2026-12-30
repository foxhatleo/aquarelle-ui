# Aquarelle fonts

```sh
npm install @aquarelle-ui/fonts
```

Import `@aquarelle-ui/fonts/styles.css` once before the theme styles for all three families. To load individual
families, choose only the imports you need.

```js
import "@aquarelle-ui/fonts/sans.css"; // Geist Variable
import "@aquarelle-ui/fonts/mono.css"; // Geist Mono Variable
import "@aquarelle-ui/fonts/serif.css"; // Newsreader Variable
```

The stylesheets declare variable faces and preserve Unicode ranges. Your bundler serves the WOFF2 files locally.
No remote font stylesheet is required.

`serif.css` also declares `Newsreader Fallback`, the system's Georgia fitted to the width and height of Newsreader. The
default serif stack names it, so titles keep their lines when Newsreader arrives late. Add it after `Newsreader Variable`
in a stack of your own. It loads no file. A system without Georgia, such as Android, skips it, and Firefox shows Georgia
itself while Newsreader loads.

Use `font-optical-sizing: auto` for Newsreader. Give the document its actual language and supply local CJK faces in the
provider if a particular regional design is required. No CJK fonts are bundled.

This package redistributes unmodified subsets of Geist, Geist Mono and Newsreader from Fontsource. Each family retains
its SIL Open Font License 1.1 and copyright notice in `dist/licenses/`. Preserve these notices if you redistribute the
fonts. The package integration code is MIT licensed.

## Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
