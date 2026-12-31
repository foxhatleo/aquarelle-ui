import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { checkConsumer } from "./check-consumer.mjs";
import { checkMinimal } from "./check-minimal.mjs";
import { pack } from "./pack.mjs";

if (process.argv.slice(2).some((name) => !["vite", "next", "minimal"].includes(name)))
  throw new Error("Expected vite, next or minimal");
const packages = pack(process.argv.slice(2).join("-"));
const root = JSON.parse(readFileSync("package.json", "utf8"));
const { devDependencies: development, dependencies: managed, peerDependencies: peers } = JSON.parse(
  readFileSync("packages/react/package.json", "utf8"),
);
const checks = ["typescript", "@types/node", "@types/react", "@types/react-dom"];
// The consumers resolve dependencies afresh, so they follow the workspace's waiting period and its exceptions.
const setting = (key) => JSON.parse(execFileSync("pnpm", ["config", "get", key, "--json"], { encoding: "utf8" }));
const minimumReleaseAge = setting("minimumReleaseAge");
const minimumReleaseAgeExclude = setting("minimumReleaseAgeExclude") ?? [];
// npm counts days and exempts whole packages rather than versions.
const npmReleaseAge = [
  `--min-release-age=${minimumReleaseAge / 1440}`,
  ...minimumReleaseAgeExclude.map((entry) => `--min-release-age-exclude=${entry.replace(/(?<=.)@.*/, "")}`),
];
const types = Object.fromEntries(checks.map((key) => [key, root.devDependencies[key]]));

for (const [framework, version] of [
  ["minimal", "8.4.6"],
  ["vite", "8.4.6"],
  ["next", "16.5.3"],
]) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(framework)) continue;
  const dir = mkdtempSync(join(tmpdir(), `aquarelle-${framework}-`));
  try {
    const minimal = framework === "minimal";
    const tool = minimal ? "vite" : framework;
    if (minimal) cpSync("fixtures/shared/tsconfig.json", join(dir, "tsconfig.json"));
    else cpSync("fixtures/shared", dir, { recursive: true });
    cpSync(`fixtures/${framework}`, dir, { recursive: true });
    const manager = minimal ? "pnpm" : (framework === "vite") !== !!process.env.REVERSE_MANAGERS ? "pnpm" : "npm";
    console.log(`Testing packed ${framework} consumer in ${dir} using ${manager}`);
    const deps = Object.fromEntries(
      Object.entries(packages).map(([name, file]) => {
        const path = `./${name.split("/")[1]}.tgz`;
        cpSync(file, join(dir, path));
        return [name, "file:" + path];
      }),
    );
    // Resolve the local transitive tarball through pnpm without exposing it to the app.
    if (minimal) for (const key of Object.keys(deps)) if (key !== "@aquarelle-ui/react") delete deps[key];
    const runtime = minimal
      ? { react: "19.2.9", "react-dom": "19.2.9" }
      : Object.fromEntries(Object.keys(peers).map((key) => [key, development[key]]));
    // One consumer follows the guide for a Mantine component we do not export.
    if (framework === "next") deps["@mantine/core"] = managed["@mantine/core"];
    const manifest = {
      private: true,
      name: "packed-consumer",
      type: "module",
      dependencies: { ...deps, ...runtime, [tool]: version },
      devDependencies: minimal
        ? { ...types, "@types/node": "24.19.5", "@types/react": "19.2.18", "@types/react-dom": "19.2.7" }
        : types,
    };
    writeFileSync(join(dir, "package.json"), JSON.stringify(manifest));
    if (manager === "pnpm")
      writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        // JSON is valid YAML.
        JSON.stringify({
          minimumReleaseAge,
          minimumReleaseAgeExclude,
          overrides: { "@aquarelle-ui/tokens": "file:./tokens.tgz" },
        }),
      );
    const options = { cwd: dir, stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } };
    execFileSync(
      manager,
      manager === "npm"
        ? ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--fetch-retries=1", ...npmReleaseAge]
        : ["install", "--ignore-scripts", "--reporter=append-only"],
      options,
    );
    if (framework === "next") {
      // Next's server types reference internal webpack declarations. Check our public surface separately first.
      const configFile = join(dir, "tsconfig.json");
      const config = JSON.parse(readFileSync(configFile, "utf8"));
      writeFileSync(
        join(dir, "tsconfig.api.json"),
        JSON.stringify({
          ...config,
          include: ["api.tsx", "article.tsx", "file-button.tsx", "originals.tsx", "props.tsx", "screen.tsx"],
        }),
      );
      execFileSync("./node_modules/.bin/tsc", ["-p", "tsconfig.api.json"], options);
      config.compilerOptions.skipLibCheck = true;
      writeFileSync(configFile, JSON.stringify(config));
    }
    if (!minimal) execFileSync(process.execPath, ["config.cjs"], options);
    execFileSync("./node_modules/.bin/tsc", [], options);
    execFileSync(
      `./node_modules/.bin/${tool}`,
      tool === "vite" ? ["build", "--logLevel", "error"] : ["build"],
      options,
    );
    if (minimal) {
      execFileSync(
        "./node_modules/.bin/vite",
        ["build", "--ssr", "server.tsx", "--outDir", "server", "--logLevel", "error"],
        options,
      );
      execFileSync(process.execPath, ["server/server.js"], options);
      await checkMinimal(options);
      continue;
    }
    if (framework === "vite") execFileSync(process.execPath, ["size.mjs"], options);
    await checkConsumer(framework, options);
  } finally {
    if (!process.env.KEEP_FIXTURE) rmSync(dir, { force: true, recursive: true });
  }
}
