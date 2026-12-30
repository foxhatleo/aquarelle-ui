import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

// The file names of Phosphor, which end in the weight unless it is the regular one. After a change, run
// `node scripts/build-icons.mjs`. https://phosphoricons.com shows all of them.
const names = [
  "arrow-clockwise-bold",
  "arrow-up-bold",
  "arrow-up-right-bold",
  "calendar-blank-bold",
  "caret-down-bold",
  "caret-left-bold",
  "caret-right-bold",
  "caret-up-bold",
  "caret-up-down-bold",
  "check-bold",
  "check-circle-bold",
  "clock-bold",
  "copy-bold",
  "file-bold",
  "info-bold",
  "minus-circle-bold",
  "pencil-simple-bold",
  "prohibit-bold",
  "question-bold",
  "stop-circle-bold",
  "stop-fill",
  "trash-bold",
  "warning-bold",
  "x-bold",
  "x-circle-bold",
];

const root = join(import.meta.dirname, "../packages/react");
const core = dirname(dirname(createRequire(join(root, "package.json")).resolve("@phosphor-icons/core")));
const drawing =
  /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256" fill="currentColor"><path d="([^"]+)"\/><\/svg>\s*$/;

export const iconsFile = join(root, "src/icons/phosphor.ts");
export const iconsLicense = join(core, "LICENSE");

/** The module with a component for each name, so that a bundle holds only the drawings it shows. */
export function iconsModule() {
  const { name, version, license } = JSON.parse(readFileSync(join(core, "package.json"), "utf8"));
  assert.equal(license, "MIT");
  const [copyright] = readFileSync(iconsLicense, "utf8").match(/^Copyright .+$/m);
  const icons = names.toSorted().map((file) => {
    const weight = /-(thin|light|bold|fill)$/.exec(file)?.[1] ?? "regular";
    const [, path] = drawing.exec(readFileSync(join(core, "assets", weight, file + ".svg"), "utf8")) ?? [];
    assert.ok(path, `${file} is not a single path`);
    const component = file.replaceAll(/(?:^|-)(\w)/g, (_, letter) => letter.toUpperCase());
    const start = `export const ${component} = /* @__PURE__ */ icon(`;
    const line = `${start}"${path}");`;
    // As Oxfmt breaks it.
    return line.length > 120 ? `${start}\n  "${path}",\n);` : line;
  });
  return `// Written by scripts/build-icons.mjs from ${name} ${version}. Add a name there instead of editing this file.
// ${copyright}. MIT License, included in this package as dist/licenses/phosphor.txt.
import { icon } from "./icon.js";

${icons.join("\n")}
`;
}

if (import.meta.main) writeFileSync(iconsFile, iconsModule());
