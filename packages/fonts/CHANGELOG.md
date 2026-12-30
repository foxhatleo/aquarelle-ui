# @aquarelle-ui/fonts

## 0.1.1

The setup guide pairs each font family with its stylesheet import so you can load just the faces you need.
The package homepage now links to [Storybook](https://aquarelle.leoliang.com/).

## 0.1.0

First release of self-hosted variable fonts for Aquarelle.

- Import `@aquarelle-ui/fonts/styles.css` for all families, or choose `sans.css` for Geist, `mono.css` for Geist Mono
  and `serif.css` for Newsreader.
- The stylesheets load local WOFF2 files by Unicode range. The serif stylesheet also defines a Georgia fallback
  sized to reduce line shifts while Newsreader loads.

Each family includes its copyright notice and SIL Open Font License 1.1 in `dist/licenses/`. Keep these files
with redistributed fonts.
