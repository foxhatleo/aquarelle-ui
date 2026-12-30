import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

// Fonts and rasterization differ between hosts, so every host renders reference images in this one image.
// Update the digest together with the Playwright version, then review and regenerate all references.
const version = "1.66.1";
const image =
  "mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199";
const platform = "linux/arm64";

const manifest = createRequire(createRequire(import.meta.url).resolve("playwright")).resolve(
  "playwright-core/package.json",
);
assert.equal(JSON.parse(readFileSync(manifest, "utf8")).version, version, "Match the image to the Playwright version");
const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();
try {
  docker("info", "--format", "{{.ServerVersion}}");
} catch {
  throw new Error("Start Docker to compare reference images. Other checks do not need it.");
}
// The container runs the driver from this checkout, so it needs no package download.
const driver = realpathSync(dirname(manifest));
const run = `run --detach --rm --init --ipc=host --platform ${platform} --publish 127.0.0.1::3000 --volume`;
const server = "node /driver/cli.js run-server --host 0.0.0.0 --port 3000 --path /";
const id = docker(...run.split(" "), driver + ":/driver:ro", image, ...server.split(" "));
let code = 1;
try {
  const address = docker("port", id, "3000/tcp").split("\n")[0];
  for (let n = 0; !docker("logs", id).includes("Listening on"); n++) {
    if (n === 100) throw new Error("The browser server did not start");
    await wait(100);
  }
  const child = spawn(
    "./node_modules/.bin/playwright",
    ["test", "--config", "playwright.visual.config.ts", ...process.argv.slice(2)],
    { stdio: "inherit", env: { ...process.env, VISUAL_ENDPOINT: `ws://${address}/` } },
  );
  [code] = await once(child, "exit");
} finally {
  docker("stop", "--time", "1", id);
}
process.exitCode = code ?? 1;
