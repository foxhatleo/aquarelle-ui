import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

import { buildFonts } from "./build-fonts.mjs";
import { iconsLicense } from "./build-icons.mjs";
import { mantineNames, mantineStyles } from "./mantine-styles.mjs";

for (const name of ["tokens", "react", "prose", "fonts"]) {
  const root = `packages/${name}`;
  const dist = `${root}/dist`;
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  writeFileSync(`${dist}/styles.css.d.ts`, "export {};\n");
  if (name === "react") copyFileSync(`${root}/src/styles.d.ts`, `${dist}/styles.css.d.ts`);
  if (name === "fonts") {
    buildFonts(root, dist);
    continue;
  }
  if (name !== "prose") execFileSync("tsc", ["-p", root], { stdio: "inherit" });
  if (name === "react") {
    mkdirSync(`${dist}/licenses`);
    copyFileSync(iconsLicense, `${dist}/licenses/phosphor.txt`);
    // A consumer may emit declarations for a component without importing its application's stylesheet.
    const features = readdirSync(root + "/src")
      .filter((feature) => feature !== "styles" && existsSync(root + "/src/" + feature + "/index.ts"))
      .toSorted();
    // The size check reads these headings to hold each feature to its own limit.
    const styles = features.map(
      (feature) => `/* Feature: ${feature} */\n` + inlineParts(`${root}/src/${feature}/styles.css`),
    );
    writeFileSync(dist + "/features.css", "@layer mantine, aquarelle;\n" + styles.join("\n"));
    for (const entry of ["index", "ssr", ...features.map((feature) => feature + "/index")]) {
      const file = `${dist}/${entry}.d.ts`;
      const prefix = entry.includes("/") ? "../" : "./";
      writeFileSync(file, '/// <reference path="' + prefix + 'styles.css.d.ts" />\n' + readFileSync(file, "utf8"));
    }
  }
  if (name === "tokens") {
    writeFileSync(`${dist}/styles.css`, await standaloneStyles());
    writeFileSync(`${dist}/foundations.css`, await rootSizes());
  } else if (name === "react") await reactStyles(root, dist);
  else writeFileSync(`${dist}/styles.css`, inlineParts(`${root}/src/styles.css`));
}

// The main stylesheet adds the Mantine files behind the public API to the theme. An application that needs a different
// set of Mantine files imports the theme by itself.
async function reactStyles(root, dist) {
  const layers = "@layer mantine, aquarelle;\n";
  const everything = '@import "@mantine/core/styles.layer.css";\n';
  const theme = inlineParts(`${root}/src/styles/styles.css`);
  if (!theme.startsWith(layers + everything))
    throw Error("The React stylesheet must begin with its layers and Mantine");
  writeFileSync(`${dist}/theme.css`, theme.replace(everything, "") + (await canvas()));
  const core = dirname(createRequire(resolve(root, "package.json")).resolve("@mantine/core/styles.css"));
  const files = mantineStyles(mantineNames(dist), core).map(
    (file) => `@import "@mantine/core/styles/${file}.layer.css";`,
  );
  writeFileSync(`${dist}/mantine.css`, files.join("\n") + "\n");
  writeFileSync(`${dist}/styles.css`, layers + '@import "./mantine.css";\n@import "./theme.css";\n');
}

// The page before the provider mounts, in place of Mantine's own white and gray. The provider's variables then win.
async function canvas() {
  const { defaultAccent, semanticColors } = await import("../packages/tokens/dist/index.js");
  const rules = ["light", "dark"].map((scheme) => {
    const { bg, text } = semanticColors(defaultAccent, scheme);
    const values = { "--mantine-color-body": bg, "--mantine-color-text": text };
    return `:root[data-mantine-color-scheme="${scheme}"]{${declarations(values)}}`;
  });
  return `@layer aquarelle{\n${rules.join("\n")}\n}\n`;
}

// Inline the parts so that each stylesheet is one file. Package imports stay for the consumer's bundler.
function inlineParts(file) {
  return readFileSync(file, "utf8").replaceAll(/^@import "(\.\/[^"]+)";\n/gm, (_, part) =>
    readFileSync(join(dirname(file), part), "utf8"),
  );
}

function declarations(values) {
  return Object.entries(values)
    .map(([name, value]) => `${name}:${value};`)
    .join("");
}

// The React stylesheet imports these. In a layer, any ordinary application rule on the root can replace them.
async function rootSizes() {
  const { foundationVariables } = await import("../packages/tokens/dist/index.js");
  return `@layer aquarelle{\n:root,:host{${declarations(foundationVariables)}}\n}\n`;
}

// Explicit scopes let plain HTML documents opt in without touching other roots or React portals.
async function standaloneStyles() {
  const { accents, defaultAccent, foundationVariables, fontVariables, colorVariables } =
    await import("../packages/tokens/dist/index.js");
  const rules = [
    `.aq-theme{${declarations({ ...foundationVariables, ...fontVariables() })}background:var(--aq-bg);color:var(--aq-text);font-family:var(--aq-font-sans);line-height:var(--aq-leading-body)}`,
  ];
  // Each scope gets the defaults. Emit only differing declarations for the other accents.
  const defaults = { light: colorVariables(defaultAccent, "light"), dark: colorVariables(defaultAccent, "dark") };
  for (const accent of accents) {
    const selector = accent === defaultAccent ? ".aq-theme" : `.aq-theme[data-accent="${accent}"]`;
    const day = colorVariables(accent, "light");
    const night = colorVariables(accent, "dark");
    // An explicit light value also needs a dark reset, even if the two dark palettes agree. Paper is always light.
    const keys = Object.keys(day).filter(
      (key) => accent === defaultAccent || day[key] !== defaults.light[key] || night[key] !== defaults.dark[key],
    );
    const select = (values) => declarations(Object.fromEntries(keys.map((key) => [key, values[key]])));
    const light = select(day);
    const dark = select(night);
    rules.push(
      `${selector}{color-scheme:light;${light}}`,
      `@media screen and (prefers-color-scheme:dark){${selector}:not([data-appearance="light"]){color-scheme:dark;${dark}}}`,
      `@media screen{${selector}[data-appearance="dark"]{color-scheme:dark;${dark}}}`,
    );
  }
  return `@layer mantine, aquarelle;\n@layer aquarelle{\n${rules.join("\n")}\n}\n`;
}
