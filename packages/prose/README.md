# @aquarelle-ui/prose

```sh
npm install @aquarelle-ui/prose
```

Import `@aquarelle-ui/prose/styles.css` and add `class="aq-prose"` to the container for a trusted article. Use
`@aquarelle-ui/react` with its provider and styles, or load `@aquarelle-ui/tokens/styles.css` and place the article inside
an `aq-theme` element. No parser, renderer or font download is included.

The styles apply to native elements only. A component inside the article keeps its own styles, and so does everything in
it. Three components pass the styles on because they hold article text: Callout, Figure and ScrollRegion. For native
text in another component, such as a Stack or a Disclosure, give that text a container with `aq-prose` too. Give a part
of the article the class `aq-not-prose` to leave its elements unstyled.

Code blocks, callouts, figures, empty states, data tables and scroll regions take the same space as paragraphs when they
stand directly in the article, or in a section, list item or similar element of it. In a Stack or Grid they keep the gap
of that layout. Use native headings, lists and tables, because Mantine's own have no margins.

The styles need a browser that supports [`@scope`](https://developer.mozilla.org/docs/Web/CSS/@scope). Your own rules
need no extra weight. Any selector outside a layer wins.

Mark up languages with `lang` and set `dir` for changes in direction. Use semantic headings, captions and table
headers. Associate a scroll region with a short, localized name around wide tables. The React package supplies
`ScrollRegion`. Wrap wide tables and long code blocks in a named scroll region for keyboard access.
Sanitize any user-supplied HTML before rendering. Always provide text equivalents for meaningful images.

A printed article shows the content of closed `details` elements and the address of links to other sites. The
Printing section of `docs/TYPOGRAPHY.md` in the repository covers wide tables and how to turn the addresses off.

## Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
