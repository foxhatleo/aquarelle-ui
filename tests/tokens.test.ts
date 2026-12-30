import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

import { tones } from "../packages/react/src/theme/tones.js";
import { defaultAccent, fontSizes, foundationVariables, semanticColors } from "../packages/tokens/src/index.js";

const packages = join(import.meta.dirname, "../packages");
const sources = ["react", "prose"].flatMap((name) =>
  readdirSync(join(packages, name, "src"), { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(css|tsx?)$/.test(file))
    .map((file) => ({ name: `${name}/${file}`, text: readFileSync(join(packages, name, "src", file), "utf8") })),
);
const styles = sources.filter(({ name }) => name.endsWith(".css"));

/** Every token that the packages read. Setting one does not count, and neither does a comment. */
function used() {
  const text = sources
    .map((source) => source.text)
    .join("\n")
    .replaceAll(/\/\*[^]*?\*\/|\s\/\/.*/g, "");
  const names = Array.from(text.matchAll(/var\((--aq-(?:[\w-]|\$\{tone\})+)/g), ([, name]) => name!);
  // Scripts read the times as numbers, which Mantine needs.
  const times = Array.from(text.matchAll(/\b(?:durations|motion)\.(\w+)/g), ([, name]) => `--aq-motion-${name}`);
  // The theme builds these names from the name of a size.
  const steps = Array.from(text.matchAll(/\bstep\("([\w-]+)"/g), ([, scale]) => scale!).flatMap((scale) =>
    Object.keys(fontSizes).map((size) => `--aq-${scale}-${size}`),
  );
  // These colors have one component each, which builds the name from its tone.
  return new Set([...names.flatMap((name) => tones.map((tone) => name.replace("${tone}", tone))), ...times, ...steps]);
}

test("the packages use every color role and every shared ring, weight, time, control padding and compact height", () => {
  const shared = ["focus", "weight", "motion", "control-padding", "control-compact", "control-fixed"].flatMap(
    (group) => {
      const names = Object.keys(foundationVariables).filter((name) => name.startsWith(`--aq-${group}-`));
      expect(names, group).not.toEqual([]);
      return names;
    },
  );
  const roles = Object.keys(semanticColors(defaultAccent, "light")).map((role) => `--aq-${role}`);
  const found = used();
  const unused = [...roles, ...shared].filter((name) => !found.has(name));
  expect(unused, "use these tokens in react or prose, or delete them").toEqual([]);
});

test("the stylesheets take the focus ring and the heavier weights from the tokens", () => {
  // A ring inside a control sets its own distance. So does one that needs more room.
  const literal =
    /^.*(?:\boutline(?:-width|-offset)?:[^;]*(?<![-.\d])2px|\bfont(?:-weight)?:[^;]*\b(?:550|600)\b).*$/gm;
  expect(styles.flatMap(({ name, text }) => (text.match(literal) ?? []).map((line) => name + line))).toEqual([]);
});

test("the stylesheets take the compact heights from the tokens", () => {
  const variables: Record<string, string> = foundationVariables;
  const [xs, sm] = ["xs", "sm"].map((size) => variables["--aq-control-fixed-" + size]!.replace(".", "\\."));
  // The smaller one is also the length of marks and hit areas, so only the size of a control counts.
  const size = "(?:min-)?(?:(?:block|inline)-size|height|width)|margin-block";
  const literal = new RegExp(`^.*(?:\\b(?:${size}):[^;]*\\b${sm}|--[\\w-]+-size\\b[^;]*\\b(?:${xs}|${sm})).*$`, "gm");
  expect(styles.flatMap(({ name, text }) => (text.match(literal) ?? []).map((line) => name + line))).toEqual([]);
});
