import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

import { build } from "vite";

const consumer = createRequire(import.meta.resolve("@aquarelle-ui/react"));
const base = dirname(dirname(consumer.resolve("@mantine/core")));
// Both sides load the same Mantine files, so the difference is what this package adds.
const styles = dirname(consumer.resolve("@aquarelle-ui/react/styles.css"));
const entry = "minimal.jsx";

/** The chunks that load with the given ones, which are those that they import statically. */
function closure(chunks, start) {
  const found = new Set(start);
  for (const name of found) for (const next of chunks[name].imports ?? []) found.add(next);
  return found;
}
const highlighter = /\/(?:@shikijs|shiki|highlight\.js)\//;

/** Build one button with its provider, optionally with every export of a feature and the given stylesheet. */
async function measure({ native = false, feature, extra }) {
  const provider = native ? "MantineProvider" : "AquarelleProvider";
  const name = native ? "@mantine/core" : "@aquarelle-ui/react";
  writeFileSync(
    entry,
    `import {createRoot} from "react-dom/client";
 ${feature ? `import * as feature from "@aquarelle-ui/react/${feature}";window.preview=feature;` : ""}
 import {${provider},Button} from "${name}";
 import "${native ? join(styles, "mantine.css") : "@aquarelle-ui/react/styles.css"}";
 ${extra ? `import "${extra}";` : ""}
 createRoot(document.getElementById("root")).render(<${provider}><Button>Save</Button></${provider}>);`,
  );
  const { output } = await build({
    configFile: false,
    logLevel: "error",
    // Match the whole name, because the stylesheet imports files below it.
    resolve: { alias: native ? [{ find: /^@mantine\/core$/, replacement: base + "/esm/index.mjs" }] : [] },
    build: { write: false, rolldownOptions: { input: entry } },
  });
  const sizes = { js: 0, css: 0, later: 0 };
  const chunks = Object.fromEntries(output.map((chunk) => [chunk.fileName, chunk]));
  const upFront = closure(
    chunks,
    output.filter((chunk) => chunk.isEntry).map((chunk) => chunk.fileName),
  );
  for (const chunk of output) {
    if (chunk.type === "chunk") {
      const included = Object.entries(chunk.modules)
        .filter(([, m]) => m.renderedLength > 0)
        .map(([key]) => key);
      if (upFront.has(chunk.fileName)) {
        sizes.js += gzipSync(chunk.code).length;
        assert.ok(!included.some((path) => highlighter.test(path)), "The highlighter must load on demand");
        // The highlighter and its languages have limits of their own below.
      } else if (!included.some((path) => highlighter.test(path))) sizes.later += gzipSync(chunk.code).length;
      if (!feature)
        assert.ok(
          !included.some(
            (path) =>
              highlighter.test(path) ||
              /\/dist\/(chat|code|editorial|data|feedback|forms|motion|workspace)\//.test(path),
          ),
          "Optional module in minimal button app",
        );
      if (!feature)
        assert.ok(
          !included.some((path) => /components\/(ColorInput|Modal|PasswordInput)\//.test(path)),
          "Unused components reached the button bundle",
        );
      // The stylesheet holds these. The width of a page appears nowhere else.
      if (!feature) assert.ok(!chunk.code.includes("58rem"), "The foundation variables reached the button bundle");
    } else if (chunk.fileName.endsWith(".css")) sizes.css += gzipSync(chunk.source).length;
    else throw Error("Unexpected asset " + chunk.fileName);
  }
  assert.ok(sizes.js > 0 && sizes.css > 0);
  return sizes;
}

// Limits are gzip bytes. docs/DEVELOPMENT.md lists the sizes behind them and how much room each area has.
const baseline = await measure({ native: true });
const minimal = await measure({});
const delta = { js: minimal.js - baseline.js, css: minimal.css - baseline.css };
console.log("Button app gzip bytes", { baseline, minimal, delta });
assert.ok(minimal.js < 110000 && delta.js < 12000);
assert.ok(minimal.css < 36500 && delta.css < 7500);
const built = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const weigh = (files) => files.reduce((sum, file) => sum + gzipSync(readFileSync("dist/" + file)).length, 0);
const upFront = closure(
  built,
  Object.keys(built).filter((key) => built[key].isEntry),
);
const js = weigh([...upFront].map((key) => built[key].file)),
  css = weigh(readdirSync("dist/assets").flatMap((file) => (file.endsWith(".css") ? "assets/" + file : [])));
console.log("Full fixture gzip bytes", { js, css });
assert.ok(js > 0 && js < 172000 && css > 0 && css < 46400);

// What a page loads when it first shows code: the library once, and then each language with those that it embeds.
const later = (key, before) => closure(built, [key]).difference(before);
const [library, ...grammars] = [...upFront]
  .flatMap((key) => built[key].dynamicImports ?? [])
  .toSorted((a, b) => Number(b.endsWith("/dist/code/grammar.js")) - Number(a.endsWith("/dist/code/grammar.js")));
const engine = later(library, upFront);
const languages = grammars
  .map((key) => {
    const files = [...later(key, upFront.union(engine))].map((chunk) => built[chunk].file);
    return { name: built[key].name, js: weigh(files) };
  })
  .toSorted((a, b) => b.js - a.js);
const onDemand = { library: weigh([...engine].map((key) => built[key].file)), languages };
console.log("On demand gzip bytes", JSON.stringify(onDemand));
assert.equal(languages.length, 22, "Every language needs a file of its own");
assert.ok(onDemand.library > 0 && onDemand.library < 44000, "The highlighter exceeded its limit");
assert.ok(languages[0].js < 200000, `${languages[0].name} exceeded the limit of a language`);

const limits = {
  chat: { js: 22000, css: 2000 },
  code: { js: 14000, css: 700 },
  data: { js: 17000, css: 900 },
  editorial: { js: 5000, css: 600 },
  feedback: { js: 32000, css: 800 },
  // The panel of the calendar comes later. An application with a Popover of its own already has most of it.
  forms: { js: 25000, css: 900, later: 22000 },
  // A part of the forms entry with styles of its own. Its JS counts above.
  dates: { css: 1000 },
  motion: { js: 5000, css: 750 },
  workspace: { js: 35000, css: 1000 },
};
// The build puts a heading before the styles of each feature.
const [layers, ...parts] = readFileSync(join(styles, "features.css"), "utf8").split(/^\/\* Feature: ([\w-]+) \*\/$/m);
const sheets = Object.fromEntries(parts.flatMap((name, i) => (i % 2 ? [] : [[name, layers + parts[i + 1]]])));
assert.deepEqual(Object.keys(sheets), Object.keys(limits), "Every feature needs a limit");
for (const [feature, limit] of Object.entries(limits)) {
  writeFileSync("feature.css", sheets[feature]);
  const size = await measure({ ...(limit.js && { feature }), extra: "./feature.css" });
  const added = { js: size.js - minimal.js, css: size.css - minimal.css, later: size.later };
  console.log("Optional gzip bytes", feature, added);
  assert.equal(added.later > 0, "later" in limit, `Review what ${feature} loads later`);
  for (const kind of Object.keys(limit))
    assert.ok(added[kind] > 0 && added[kind] < limit[kind], `${feature} exceeded its ${kind} limit`);
}
const features = (await measure({ extra: "@aquarelle-ui/react/features.css" })).css - minimal.css;
console.log("All feature styles gzip bytes", features);
assert.ok(features > 0 && features < 7300, "Feature styles exceeded their shared limit");
