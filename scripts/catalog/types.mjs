import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";

import { SignatureKind, SymbolFlags, TypeFormatFlags } from "typescript/sync";

const root = resolve(import.meta.dirname, "../../packages/react");
const dist = (resolve(root, "dist") + sep).toLowerCase();
const isOwn = ({ declarations }) =>
  !declarations.length || declarations.some(({ path }) => path.toLowerCase().startsWith(dist));
const isType = ({ flags }) => Boolean(flags & (SymbolFlags.TypeAlias | SymbolFlags.Interface));
/** The names in the text of a type, without those inside a literal. */
const namesIn = (text) => Array.from(text.replaceAll(/"[^"]*"/g, "").matchAll(/\b[A-Z]\w*/g), ([name]) => name);

/** Every type of this package by name, with the entry that exports it. Applications cannot import the others. */
function ownTypes(checker, program) {
  const types = new Map();
  const files = program.getSourceFileNames().filter((file) => file.toLowerCase().startsWith(dist));
  const names = files.flatMap((file) => program.getSourceFile(file).statements.flatMap(({ name }) => name ?? []));
  for (const symbol of checker.getSymbolAtLocation(names))
    if (symbol && isType(symbol)) types.set(symbol.name, { symbol });
  const { exports } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  // The main entry comes first in the package. Read it last, so that it wins.
  for (const [path, target] of Object.entries(exports).toReversed()) {
    const source = target.default?.endsWith(".js") && program.getSourceFile(resolve(root, target.types));
    if (!source) continue;
    for (const item of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
      const symbol = item.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item;
      if (isType(symbol) && isOwn(symbol))
        types.set(item.name, { symbol, entry: "@aquarelle-ui/react" + path.slice(1) });
    }
  }
  return types;
}

/**
 * Define each type of this package that one of these texts names, and those that the definitions name in turn. A
 * definition has its members, its literal values, the members of each shape for a choice between objects, or the text of
 * a function.
 */
export function defineTypes(extractor, program, texts, record) {
  const { checker } = extractor;
  const own = ownTypes(checker, program);
  const print = (types, flags) =>
    extractor.print(types, flags).map((text) => text.replaceAll(/import\("[^"]*"\)\./g, ""));
  function define({ symbol, entry }) {
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const description = checker.getDocumentationCommentOfSymbol(symbol) || undefined;
    const members = type.isUnionType() ? type.getTypes() : [type];
    const options = members.every((member) => member.isStringLiteralType()) && members.map((member) => member.value);
    if (options) return { entry, description, options };
    // A pattern such as `${number}px solid border` has no list of values.
    if (members.every((member) => member.isStringLiteralType() || member.isTemplateLiteralType()))
      return { entry, description, forms: print([type], TypeFormatFlags.InTypeAlias) };
    const describe = (properties) => Array.from(extractor.describe(properties).values(), record);
    // A choice between plain objects keeps its shapes. Props with a choice are listed together.
    if (members.length > 1 && print(members).every((text) => text.startsWith("{")))
      return { entry, description, shapes: extractor.properties(members).map(describe) };
    if (checker.getSignaturesOfType(type, SignatureKind.Call).length)
      return { entry, description, forms: print([type], TypeFormatFlags.InTypeAlias) };
    return { entry, description, fields: describe(extractor.properties([type])[0].filter(isOwn)) };
  }
  const types = {};
  const names = new Set(texts.flatMap(namesIn));
  // The set grows while it is read, because these types can name others.
  for (const name of names) {
    const found = own.get(name);
    if (!found) continue;
    const type = (types[name] = define(found));
    const members = type.fields ?? type.shapes?.flat() ?? [];
    assert(type.options?.length || type.forms?.length || members.length, name + " has no definition");
    for (const text of type.forms ?? members.map((field) => field.type))
      for (const next of namesIn(text)) names.add(next);
  }
  return types;
}
