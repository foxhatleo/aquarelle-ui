import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const families = { sans: "geist", mono: "geist-mono", serif: "newsreader" };

// Newsreader is narrower than Georgia, so titles would wrap differently until it arrives. These faces fit Georgia to its
// average width, measured in Chromium at 26 to 44px for the bold faces and at 21px, the size of a quotation, for the
// others. Android has neither Georgia nor a measured replacement. The sans face needs none, because the system face that
// stands in for it moves a page by about 1px.
const fallbacks = [
  { local: "Georgia", style: "normal", weight: "200 599", width: 0.913 },
  { local: "Georgia Bold", style: "normal", weight: "600 800", width: 0.844 },
  { local: "Georgia Italic", style: "italic", weight: "200 599", width: 0.833 },
  { local: "Georgia Bold Italic", style: "italic", weight: "600 800", width: 0.784 },
];
// The height of Newsreader above and below the baseline. The browser scales these with the width.
const metrics = { ascent: 0.74, descent: 0.26 };
const percent = (value) => Number((value * 100).toFixed(1)) + "%";
function fallbackRules(name, ranges) {
  // Without the range, a shrunken Georgia would also replace the system face for scripts that the family lacks.
  const range = [...new Set(Object.values(ranges).flatMap((value) => value.split(",")))].join(",");
  return fallbacks.map(
    ({ local, style, weight, width }) => `@font-face {
  font-family: "${name} Fallback";
  font-style: ${style};
  font-weight: ${weight};
  src: local("${local}");
  size-adjust: ${percent(width)};
  ascent-override: ${percent(metrics.ascent / width)};
  descent-override: ${percent(metrics.descent / width)};
  line-gap-override: 0%;
  unicode-range: ${range};
}`,
  );
}

// Keep the original subset files intact so browsers fetch only the scripts and styles they use.
export function buildFonts(root, dist) {
  const source = createRequire(resolve(root, "package.json"));
  mkdirSync(`${dist}/files`, { recursive: true });
  mkdirSync(`${dist}/licenses`, { recursive: true });
  for (const [role, name] of Object.entries(families)) {
    const id = "@fontsource-variable/" + name;
    const meta = source(id + "/metadata.json");
    const ranges = source(id + "/unicode.json");
    assert.equal(meta.license.type, "OFL-1.1");
    const license = source.resolve(id + "/LICENSE");
    assert.ok(readFileSync(license, "utf8").includes("Copyright"));
    copyFileSync(license, `${dist}/licenses/${name}.txt`);
    const rules = [];
    // Newsreader's standard build includes both optical size and weight.
    const axes = meta.variable.opsz ? "standard" : "wght";
    for (const style of meta.styles) {
      for (const [subset, range] of Object.entries(ranges)) {
        const file = `${name}-${subset}-${axes}-${style}.woff2`;
        copyFileSync(source.resolve(id + "/files/" + file), `${dist}/files/${file}`);
        rules.push(`@font-face {
  font-family: "${meta.family} Variable";
  font-style: ${style};
  font-weight: ${meta.variable.wght.min} ${meta.variable.wght.max};
  font-display: swap;
  src: url("./files/${file}") format("woff2");
  unicode-range: ${range};
}`);
      }
    }
    if (role === "serif") rules.push(...fallbackRules(meta.family, ranges));
    writeFileSync(`${dist}/${role}.css`, rules.join("\n") + "\n");
  }
  writeFileSync(
    `${dist}/styles.css`,
    Object.keys(families)
      .map((name) => `@import "./${name}.css";\n`)
      .join(""),
  );
}
