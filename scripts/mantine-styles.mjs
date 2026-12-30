import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Covers imports and re-exports, with their names, and imports for side effects. Both compilers start them on a line.
const statement = /^(?:import|export)\s*(?:([^"';()=]*?)\bfrom\s*)?"([^"]+)"/gm;

/** The names a built package imports from Mantine, including those it passes on to consumers. */
export function mantineNames(dist) {
  const names = new Set();
  for (const file of readdirSync(dist, { recursive: true }).filter((path) => path.endsWith(".js"))) {
    const source = readFileSync(join(dist, file), "utf8");
    const clauses = Array.from(source.matchAll(statement))
      .filter(([, , from]) => from === "@mantine/core")
      .map(([, clause]) => /^\{([^}]*)\}\s*$/.exec(clause ?? "")?.[1]);
    // Anything else would hide which styles the package needs.
    if (clauses.includes(undefined) || clauses.length !== source.split('"@mantine/core').length - 1)
      throw Error(`Import names from "@mantine/core" in ${file}`);
    for (const entry of clauses.join(",").split(",")) if (entry.trim()) names.add(entry.trim().split(/\s+as\s+/)[0]);
  }
  return [...names];
}

/**
 * The Mantine stylesheets behind the given exports, in the order of Mantine's full sheet. Mantine compiles each source
 * module to its own file, so following the imports finds every style that a component or its parts can apply.
 */
export function mantineStyles(names, core) {
  const index = join(core, "esm/index.mjs");
  const sources = exportedFrom(readFileSync(index, "utf8"));
  const queue = names.map((name) => {
    if (!sources.has(name)) throw Error(`Mantine does not export ${name}`);
    return [index, sources.get(name)];
  });
  const modules = new Set();
  const styles = new Set();
  for (const [importer, path] of queue) {
    if (!path.startsWith(".")) continue;
    const file = join(dirname(importer), path);
    if (modules.has(file)) continue;
    modules.add(file);
    const style = /([^/]+?)(?:\.module)?\.css\.mjs$/.exec(path)?.[1];
    if (style) styles.add(style);
    else for (const [, , next] of readFileSync(file, "utf8").matchAll(statement)) queue.push([file, next]);
  }
  const sheet = readFileSync(join(core, "styles.layer.css"), "utf8");
  const position = new Map(Array.from(styles, (name) => [name, locate(sheet, core, name)]));
  return [...styles].toSorted((a, b) => position.get(a) - position.get(b));
}

function exportedFrom(source) {
  const sources = new Map();
  for (const [, clause, from] of source.matchAll(statement))
    for (const [, name] of (clause ?? "").matchAll(/(\w+)\s*(?=[,}])/g)) sources.set(name, from);
  // Follow a name that the index renames as it exports it.
  for (const [, clause] of source.matchAll(/^export\s*\{([^}]*)\}\s*;?\s*$/gm))
    for (const [, local, name] of clause.matchAll(/(\w+)\s+as\s+(\w+)/g)) sources.set(name, sources.get(local));
  return sources;
}

function locate(sheet, core, name) {
  const file = join(core, "styles", name + ".layer.css");
  if (!existsSync(file)) throw Error(`Mantine has no layer stylesheet for ${name}`);
  const [, rules] = /^@layer mantine \{([^]*)\}\s*$/.exec(readFileSync(file, "utf8")) ?? [];
  const position = rules === undefined ? -1 : sheet.indexOf(rules.trim());
  if (position < 0) throw Error(`Mantine's full stylesheet does not contain ${name}.layer.css`);
  return position;
}
