const assert = require("node:assert/strict");

// A CommonJS build configuration reads tokens and server helpers from the ESM packages.
const { semanticColors, zIndex, foundationVariables } = require("@aquarelle-ui/tokens");
const { getDocumentProps } = require("@aquarelle-ui/react/ssr");
const manifest = require("@aquarelle-ui/react/package.json");

assert.match(semanticColors("aqua", "light").bg, /^#/);
for (const [key, level] of Object.entries(zIndex)) {
  assert.ok(Number.isInteger(level));
  assert.equal(foundationVariables[`--aq-z-${key}`], String(level));
}
assert.equal(getDocumentProps({ appearance: "dark" })["data-mantine-color-scheme"], "dark");
assert.equal(manifest.name, "@aquarelle-ui/react");
