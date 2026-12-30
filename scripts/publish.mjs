import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

import { pack, published } from "./pack.mjs";

// Uploads the checked tarballs. Without --confirm it only packs them and names what it would upload.
const confirm = process.argv.includes("--confirm");
const text = (command, ...args) => execFileSync(command, args, { encoding: "utf8" }).trim();
const versions = Object.fromEntries(
  published.map((name) => [
    name,
    JSON.parse(readFileSync(`packages/${name.split("/")[1]}/package.json`, "utf8")).version,
  ]),
);
if (confirm) {
  // A workflow checkout can have a detached HEAD. Verify the commit as well as the triggering branch.
  const onMain =
    process.env.GITHUB_ACTIONS === "true"
      ? process.env.GITHUB_REF === "refs/heads/main" && process.env.GITHUB_SHA === text("git", "rev-parse", "HEAD")
      : text("git", "branch", "--show-current") === "main";
  if (!onMain) throw Error("Publish only from main. Omit --confirm to rehearse on another branch.");
  const early = published.filter((name) => versions[name] === "0.0.0");
  if (early.length) throw Error(`Run "pnpm exec changeset version" first. No version yet: ${early.join(", ")}`);
  if (text("git", "status", "--porcelain")) throw Error("Commit or remove local changes before publishing");
}

const tarballs = pack("release");
const registry = text("npm", "config", "get", "registry").replace(/\/$/, "");
for (const name of published) {
  const version = versions[name];
  const label = `${name}@${version} (${basename(tarballs[name])})`;
  if (!confirm) {
    console.log("Would publish", label);
    continue;
  }
  // Packages have their own versions, and a run that stopped halfway can start again.
  const { ok, status } = await fetch(`${registry}/${name.replace("/", "%2f")}/${version}`);
  if (!ok && status !== 404) throw Error(`The registry answered ${status} for ${name}`);
  if (ok) console.log("Already published", label);
  else {
    execFileSync("npm", ["publish", tarballs[name], "--access", "public"], { stdio: "inherit" });
    console.log("Published", label);
  }
}
if (!confirm) console.log("Nothing was uploaded. Add --confirm to publish.");
