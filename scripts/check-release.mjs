import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

// Exercise versioning in an isolated copy. Never mutate the checkout or acquire registry credentials.
const cwd = mkdtempSync(join(tmpdir(), "aquarelle-version-"));
const projects = [".", "apps/storybook", ...readdirSync("packages").map((name) => "packages/" + name)];
try {
  for (const name of [
    "pnpm-workspace.yaml",
    ".changeset",
    ...projects.map((project) => join(project, "package.json")),
  ]) {
    cpSync(name, join(cwd, name), { recursive: true });
  }
  const read = (dir) => JSON.parse(readFileSync(join(cwd, dir, "package.json"), "utf8"));
  const before = projects.map(read);
  const changes = readdirSync(join(cwd, ".changeset")).filter((file) => file.endsWith(".md") && file !== "README.md");
  // After versioning, Changesets exits with an error for an empty queue. Check the edited release notes instead.
  if (changes.length) {
    execFileSync(resolve("node_modules/.bin/changeset"), ["version"], {
      cwd,
      stdio: "inherit",
      env: { ...process.env, npm_config_offline: "true" },
    });
  }
  const after = projects.map(read);
  for (const [index, pkg] of after.entries()) {
    assert.equal(pkg.private, before[index].private);
    assert.equal(pkg.name, before[index].name);
    if (index < 2) assert.equal(pkg.version, before[index].version);
    const changed = pkg.version !== before[index].version;
    if (changed || (!changes.length && !pkg.private)) {
      const notes = readFileSync(join(changed ? cwd : ".", projects[index], "CHANGELOG.md"), "utf8");
      const [heading, ...body] = notes.split(/^## /m)[1]?.split("\n") ?? [];
      assert.equal(heading?.trim(), pkg.version, `Latest changelog heading for ${pkg.name}`);
      assert.ok(body.join("\n").trim(), `Empty changelog for ${pkg.name}`);
      console.log(pkg.name, changed ? `${before[index].version} → ${pkg.version}` : pkg.version);
    }
  }
  if (changes.length) assert.ok(after.some((pkg, i) => pkg.version !== before[i].version));
} finally {
  rmSync(cwd, { force: true, recursive: true });
}
