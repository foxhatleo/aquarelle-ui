import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

// Everything that may go to npm, in the order in which the packages need each other.
const names = ["tokens", "prose", "react", "fonts"];
export const published = names.map((name) => "@aquarelle-ui/" + name);

const iconsLicense = "package/dist/licenses/phosphor.txt";

// Concurrent consumer checks need separate directories because each run replaces its tarballs.
export function pack(consumer) {
  const dir = resolve(".cache", consumer ? "packs-" + consumer : "packs");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const packages = {};
  for (const name of names) {
    execFileSync("pnpm", ["pack", "--pack-destination", dir], { cwd: `packages/${name}`, stdio: "inherit" });
    const tgz = resolve(
      dir,
      readdirSync(dir).find((file) => file.includes(`-${name}-`)),
    );
    const files = execFileSync("tar", ["-tzf", tgz], { encoding: "utf8" }).trim().split("\n");
    for (const path of files) {
      if (name === "fonts" && /^package\/dist\/(?:files\/[a-z0-9-]+\.woff2|licenses\/[a-z-]+\.txt)$/.test(path))
        continue;
      if (name === "react" && path === iconsLicense) continue;
      if (!/^package\/(?:dist\/[^.].*\.(?:css|js|d\.ts)|LICENSE|README\.md|CHANGELOG\.md|package\.json)$/.test(path))
        throw Error(`Unexpected packed file ${path}`);
    }
    if (!files.includes("package/LICENSE")) throw Error(`Missing license: ${name}`);
    if (!files.includes("package/CHANGELOG.md")) throw Error(`Missing changelog: ${name}`);
    if (name === "react" && !files.includes(iconsLicense)) throw Error("Missing license for the icons");
    const manifest = JSON.parse(execFileSync("tar", ["-xOf", tgz, "package/package.json"], { encoding: "utf8" }));
    if (JSON.stringify(manifest).includes("workspace:") || manifest.private || !published.includes(manifest.name))
      throw Error("Invalid public package manifest");
    for (const target of Object.values(manifest.exports).flatMap((entry) =>
      typeof entry === "string" ? [entry] : Object.values(entry),
    )) {
      if (target === "./dist/files/*" && name === "fonts") continue;
      if (!files.includes("package" + target.slice(1))) throw Error("Missing export " + target);
    }
    if (name === "fonts") checkFonts(tgz, files);
    execFileSync("publint", [tgz, "--strict"], { stdio: "inherit" });
    const entries = Object.keys(manifest.exports).filter(
      (entry) => !/\.(?:css|json)$/.test(entry) && !entry.startsWith("./files/"),
    );
    if (entries.length)
      execFileSync("attw", [tgz, "--quiet", "--profile", "esm-only", "--entrypoints", ...entries], {
        stdio: "inherit",
      });
    packages[manifest.name] = tgz;
  }
  return packages;
}

function checkFonts(tgz, files) {
  for (const family of ["geist", "geist-mono", "newsreader"]) {
    if (!files.includes("package/dist/licenses/" + family + ".txt")) throw Error("Missing license for " + family);
  }
  for (const role of ["sans", "mono", "serif"]) {
    const css = execFileSync("tar", ["-xOf", tgz, "package/dist/" + role + ".css"], { encoding: "utf8" });
    const urls = Array.from(css.matchAll(/url\("\.\/(files\/[^"]+\.woff2)"\)/g));
    if (!urls.length) throw Error("No font files for " + role);
    for (const [, file] of urls) {
      if (!files.includes("package/dist/" + file)) throw Error("Missing font file " + file);
    }
  }
}
