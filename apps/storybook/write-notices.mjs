import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Include only the notices in the public directory. The rest of the catalog cache stays private.
const output = join(import.meta.dirname, ".cache/notices");
const licenses = new Map();
function include(path, name) {
  const text = readFileSync(path, "utf8").replaceAll("\r\n", "\n").trim();
  if (!text) throw Error(`Missing license text for ${name}`);
  if (!licenses.has(text)) licenses.set(text, []);
  licenses.get(text).push(name);
}

const root = join(import.meta.dirname, "../..");
include(join(root, "LICENSE"), "Aquarelle");
for (const folder of ["packages/react", "apps/storybook"]) {
  const base = join(root, folder);
  const { dependencies } = JSON.parse(readFileSync(join(base, "package.json"), "utf8"));
  const packages = Object.keys(dependencies).filter((name) => !name.startsWith("@aquarelle-ui/"));
  // The React package embeds drawings from Phosphor Core. Storybook also uses Phosphor React directly.
  if (folder === "packages/react") packages.push("@phosphor-icons/core");
  else packages.push("storybook", "@storybook/addon-docs", "@storybook/addon-a11y");
  for (const name of packages) {
    const dir = join(base, "node_modules", name);
    const { version } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const file = readdirSync(dir).find((entry) => /^license(?:\.md|\.txt)?$/i.test(entry));
    if (!file) throw Error(`Missing license for ${name}`);
    include(join(dir, file), `${name} ${version}`);
  }
}

mkdirSync(output, { recursive: true });
const sections = Array.from(licenses, ([text, names]) => names.join("\n") + "\n\n" + text);
writeFileSync(join(output, "third-party.txt"), sections.join("\n\n--------------------\n\n") + "\n");
