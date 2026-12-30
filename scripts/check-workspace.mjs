import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { iconsFile, iconsModule } from "./build-icons.mjs";
import { brokenLinks } from "./markdown-links.mjs";
import { published } from "./pack.mjs";
import { oversized } from "./source-size.mjs";

// Functions that would only hand their state back and forth if they were split. Each limit leaves room for a fix, not
// for another task.
const exceptions = {
  "packages/react/src/chat/session.ts createSession": {
    limit: 240,
    reason: "Every action has to know which request runs, so that a late chunk cannot reach a newer one.",
  },
  "packages/react/src/chat/draft.ts useDraft": {
    limit: 130,
    reason: "Sending, clearing and restoring the text decide together what the reader finds in the field.",
  },
};
const cwd = join(import.meta.dirname, "..");
const workspaces = JSON.parse(
  execFileSync("pnpm", ["list", "-r", "--depth", "-1", "--json"], { cwd, encoding: "utf8" }),
);
assert.ok(workspaces.some((entry) => entry.name === "aquarelle-workspace"));
for (const name of published)
  assert.ok(
    workspaces.some((entry) => entry.name === name),
    `Missing ${name}`,
  );
for (const { path } of workspaces) {
  const file = join(path, "package.json");
  const manifest = JSON.parse(readFileSync(file, "utf8"));
  if (published.includes(manifest.name)) {
    assert.equal(manifest.private, undefined, `${file} is a public package`);
    assert.deepEqual(manifest.publishConfig, { access: "public" }, `Review publication settings in ${file}`);
    // Trusted publishing compares this address with the repository that runs the workflow.
    assert.deepEqual(
      manifest.repository,
      { type: "git", url: "git+https://github.com/foxhatleo/aquarelle-ui.git", directory: relative(cwd, path) },
      `Review the repository in ${file}`,
    );
  } else {
    assert.equal(manifest.private, true, `${file} must remain private. Only ${published.join(", ")} are public`);
    assert.equal(manifest.publishConfig, undefined, `Review publication settings in ${file}`);
  }
}

// Tests and fixtures are lists of independent cases, so their length says little.
const code = ["packages/*/src", "apps/storybook/src", "apps/storybook/.storybook", "scripts"];
const files = code.flatMap((folder) => globSync(folder + "/**/*.{ts,tsx,mts,mjs,css}", { cwd })).toSorted();
assert.ok(files.length > 100);
const sources = Object.fromEntries(files.map((file) => [file, readFileSync(join(cwd, file), "utf8")]));
const problems = oversized(sources, exceptions);
assert.equal(problems.length, 0, "Code length (see Split long code in docs/DEVELOPMENT.md):\n" + problems.join("\n"));

assert.equal(
  readFileSync(iconsFile, "utf8"),
  iconsModule(),
  "The icons differ from their list. Run node scripts/build-icons.mjs",
);

// New files count before they are staged, and ignored ones never do, because a fresh checkout does not have them.
const listed = ["ls-files", "-z", "--cached", "--others", "--exclude-standard"];
const present = execFileSync("git", listed, { cwd, encoding: "utf8" })
  .split("\0")
  .filter((file) => file && existsSync(join(cwd, file)));
const guides = present.filter((file) => file.endsWith(".md"));
assert.ok(guides.length > 10);
const documents = Object.fromEntries(guides.map((file) => [file, readFileSync(join(cwd, file), "utf8")]));
const broken = brokenLinks(documents, present);
assert.equal(broken.length, 0, "Links in Markdown that lead nowhere:\n" + broken.join("\n"));
