import { globSync, readFileSync } from "node:fs";

import { expect, test } from "vitest";

import { shard, visits } from "../scripts/catalog/shard.mjs";

test("changesets leave commits and private package tags to the maintainer", () => {
  const config = JSON.parse(readFileSync(".changeset/config.json", "utf8"));
  expect(config).toMatchObject({ access: "public", commit: false, privatePackages: { tag: false } });
});

test("packages ship their changelog and load from CommonJS", () => {
  for (const name of ["react", "tokens", "prose", "fonts"]) {
    const manifest = JSON.parse(readFileSync(`packages/${name}/package.json`, "utf8"));
    expect(manifest.files, name).toContain("CHANGELOG.md");
    expect(manifest.exports["./package.json"], name).toBe("./package.json");
    for (const [entry, target] of Object.entries(manifest.exports))
      if (typeof target === "object") expect(Object.keys(target as object), name + entry).toEqual(["types", "default"]);
  }
});

test("library components use the buttons that stay focused while loading", () => {
  const direct = globSync("packages/react/src/**/*.tsx").filter((file) =>
    /import \{[^}]*\b(Button|ActionIcon)\b(?! as)[^}]*\} from "@mantine\/core"/.test(readFileSync(file, "utf8")),
  );
  expect(direct).toEqual([]);
});

test("new dependency versions wait at least fourteen days in the workspace and the packed consumers", () => {
  const age = readFileSync("pnpm-workspace.yaml", "utf8").match(/^minimumReleaseAge: (\d+)$/m)?.[1];
  expect(Number(age)).toBeGreaterThanOrEqual(14 * 24 * 60);
  const script = readFileSync("scripts/test-package.mjs", "utf8");
  expect(script).toContain("--min-release-age=");
  expect(script).not.toMatch(/minimumReleaseAge"?: *\d|--min-release-age=\d/);
});

test("parts of the story scan cover every visit once and audit the documentation once", () => {
  const all = visits(["one--playground", "two--playground", "patterns--fields"]);
  expect(all).toHaveLength(18);
  expect(new Set(all.map((visit) => JSON.stringify(visit))).size).toBe(all.length);
  for (const total of [1, 4, 25]) {
    const parts = Array.from({ length: total }, (_, i) => shard(all, `${i + 1}/${total}`));
    expect(parts.filter((part) => part.first)).toHaveLength(1);
    const key = (visit: object) => JSON.stringify(visit);
    expect(parts.flatMap(({ part }) => part.map(key)).toSorted()).toEqual(all.map(key).toSorted());
  }
  expect(shard(all, undefined)).toEqual({ part: all, first: true });
});

test("the story scan rejects a part that would skip examples silently", () => {
  for (const option of ["", "0/4", "5/4", "1", "1/0", "a/b"]) expect(() => shard([1], option)).toThrow("--shard");
});
