import { isFunctionLikeDeclaration, SyntaxKind } from "typescript/ast";
import { API } from "typescript/sync";

const limits = { file: 500, component: 250, function: 80 };
// A function without a name of its own takes that of what it is assigned to, through calls such as `memo` around it.
const wrappers = new Set([
  SyntaxKind.CallExpression,
  SyntaxKind.ParenthesizedExpression,
  SyntaxKind.AsExpression,
  SyntaxKind.SatisfiesExpression,
]);
function nameOf(node) {
  if (node.name) return node.name.text;
  let owner = node.parent;
  while (wrappers.has(owner.kind)) owner = owner.parent;
  return owner.name?.text;
}

/** Every function of a file with its first line and its length. The comment above it does not count. */
function functionsIn(source, jsx) {
  const found = [];
  const lineAt = (position) => source.getLineAndCharacterOfPosition(position).line + 1;
  function visit(node) {
    if (isFunctionLikeDeclaration(node) && node.body) {
      const line = lineAt(node.getStart(source));
      const name = nameOf(node);
      // The rule that React and JSX use: a component starts with a capital.
      const kind = jsx && /^[A-Z]/.test(name) ? "component" : "function";
      found.push({ name, kind, line, lines: lineAt(node.end) - line + 1 });
    }
    node.forEachChild(visit);
  }
  source.statements.forEach(visit);
  return found;
}

/**
 * Report the files, components and functions of `sources`, which maps paths to text, that are longer than AGENTS.md
 * allows. An exception raises the limit of a path, or of a path and a name. It is reported when nothing needs it.
 */
export function oversized(sources, exceptions = {}) {
  const problems = [];
  const needed = new Set();
  function check(key, lines, kind, subject) {
    if (lines <= limits[kind]) return;
    needed.add(key);
    const limit = exceptions[key]?.limit ?? limits[kind];
    if (lines > limit) problems.push(`${subject} has ${lines} lines, and ${limit} are allowed.`);
  }
  const api = new API();
  try {
    for (const [file, text] of Object.entries(sources)) {
      check(file, text.replace(/\n$/, "").split("\n").length, "file", file);
      if (!/\.m?[jt]sx?$/.test(file)) continue;
      using parsed = api.createSourceFile("/" + file, text);
      for (const { name, kind, line, lines } of functionsIn(parsed.sourceFile, file.endsWith("x")))
        check(
          `${file} ${name}`,
          lines,
          kind,
          `${file}:${line} ${name ? `The ${kind} ${name}` : "A function without a name"}`,
        );
    }
  } finally {
    api.close();
  }
  for (const [key, { reason }] of Object.entries(exceptions)) {
    if (!needed.has(key)) problems.push(`The exception for ${key} is not needed. Remove it.`);
    else if (!reason) problems.push(`The exception for ${key} needs a reason.`);
  }
  return problems;
}
