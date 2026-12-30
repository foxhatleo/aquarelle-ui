import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";

import { API, SignatureKind, SymbolFlags, TypeFormatFlags } from "typescript/sync";

/** Open declaration or source files with the options of a tsconfig file, and close the compiler afterwards. */
export function withTypes(files, config, read) {
  const api = new API();
  try {
    const compilerOptions = api.parseConfigFile(config).options;
    const snapshot = api.createSnapshot({ createPrograms: [{ rootFiles: files, compilerOptions }] });
    const { program, checker } = snapshot.getProjects().find((p) => p.program.getRootFileNames().includes(files[0]));
    return read(new Extractor(api, checker), program);
  } finally {
    api.close();
  }
}

/** Reads the properties of types for the catalog and for the snapshot of the public API. */
class Extractor {
  constructor(api, checker) {
    this.api = api;
    this.checker = checker;
  }
  batch(items, request) {
    const out = [];
    for (let i = 0; i < items.length; i += 500) out.push(...this.api.batch(...items.slice(i, i + 500).map(request)));
    return out;
  }
  print(types, flags = 0) {
    return this.batch(types, (type) =>
      this.checker.typeToString.gen(type, undefined, TypeFormatFlags.NoTruncation | flags),
    );
  }
  /** The properties of each type. A union contributes those of every member. */
  properties(types) {
    const parts = types.map((type) => (type.isUnionType() ? [...type.getTypes(), type] : [type]));
    const unique = [...new Set(parts.flat())];
    const found = this.batch(unique, (type) => this.checker.getPropertiesOfType.gen(type));
    const properties = new Map(unique.map((type, i) => [type, found[i]]));
    return parts.map((members) => [
      ...new Map(members.flatMap((type) => properties.get(type)).map((property) => [property.name, property])).values(),
    ]);
  }
  /** Describe properties. One typed as undefined exists only to reject a value, so it has no description. */
  describe(properties) {
    const values = this.checker.getTypeOfSymbol(properties);
    const unique = [...new Set(values)];
    const formatted = new Map(this.print(unique).map((text, i) => [unique[i], text]));
    const comments = this.batch(properties, (p) => this.checker.getDocumentationCommentOfSymbol.gen(p));
    const tags = this.batch(properties, (p) => this.checker.getJsDocTagsOfSymbol.gen(p));
    return new Map(
      properties.flatMap((property, i) => {
        const required = !(property.flags & SymbolFlags.Optional);
        const text = formatted.get(values[i]);
        // An optional property can always be left out. A required one that can be undefined says so.
        const type = required ? text : text.replace(/ \| undefined$/, "");
        if (type === "undefined") return [];
        const record = {
          name: property.name,
          type,
          required,
          comment: comments[i],
          initial: tags[i].find((tag) => tag.name === "default")?.text,
          value: values[i],
        };
        return [[property, record]];
      }),
    );
  }
}

/** Read the entries with JavaScript of a built package. */
function withPackage(root, read) {
  const { exports } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  const entries = Object.entries(exports).filter(([, target]) => target.default?.endsWith(".js"));
  const files = entries.map(([, target]) => resolve(root, target.types));
  const core = dirname(dirname(createRequire(resolve(root, "package.json")).resolve("@mantine/core")));
  const mantine = join(core, "lib/index.d.ts");
  return withTypes([...files, mantine], resolve(root, "tsconfig.json"), (extractor, program) => {
    const reader = new Reader(extractor, program, resolve(root, "dist") + sep, mantine);
    const modules = files.map((file) => reader.exportsOf(file));
    return read(
      reader,
      entries.map(([entry], i) => [entry === "." ? "root" : entry.slice(2), modules[i]]),
    );
  });
}

/**
 * The public types of a built package, as lines of text for each entry with JavaScript. A property has its name, a
 * question mark if it is optional, and its type. Only what the package declares itself is listed, because inherited
 * properties change with the versions of Mantine and React. A type based on Mantine also names the props it leaves out.
 */
export function publicTypes(root) {
  return withPackage(root, (reader, entries) => {
    const covered = new Set(entries.flatMap(([, module]) => Array.from(module.values(), ({ id }) => id)));
    return Object.fromEntries(entries.map(([entry, module]) => [entry, reader.sections(module, covered)]));
  });
}

/**
 * What the comments of a built package leave out: the description of a property, or the default of an optional switch,
 * number or choice of words. A property of any type that an application can meet counts, down to the arguments and the
 * result of a function.
 */
export function undocumented(root) {
  return withPackage(root, (reader, entries) => reader.undocumented(entries.map(([, module]) => module)));
}

/**
 * The props that each component of a built package takes from Mantine, with their types. Parts such as Menu.Item have an
 * entry of their own, and so do the props that a component hands to a part. The style props are only counted, and those that
 * every component has from the Box are listed there.
 */
export function mantineProps(root) {
  return withPackage(root, (reader, entries) => {
    const components = new Map();
    for (const [, module] of entries)
      for (const [name, symbol] of module)
        if (/^[A-Z]/.test(name) && !isType(symbol)) reader.inherited(name, symbol, components);
    return Object.fromEntries(Array.from(components).toSorted(byName));
  });
}

const byName = ([a], [b]) => (a < b ? -1 : 1);

class Reader {
  constructor(extractor, program, dist, mantine) {
    this.extractor = extractor;
    this.checker = extractor.checker;
    this.program = program;
    this.dist = dist.toLowerCase();
    this.mantine = this.exportsOf(mantine);
    // Every named type in the package, exported or not.
    const names = program
      .getSourceFileNames()
      .filter((file) => file.toLowerCase().startsWith(this.dist))
      .flatMap((file) => program.getSourceFile(file).statements.flatMap(({ name }) => (name ? [name] : [])));
    const symbols = this.checker.getSymbolAtLocation(names).filter((symbol) => symbol && isType(symbol));
    this.types = Map.groupBy(symbols, (symbol) => symbol.name);
  }
  exportsOf(file) {
    const symbols = this.checker.getExportsOfModule(this.checker.getSymbolAtLocation(this.program.getSourceFile(file)));
    const target = (symbol) => (symbol.flags & SymbolFlags.Alias ? this.checker.getAliasedSymbol(symbol) : symbol);
    return new Map(symbols.map((symbol) => [symbol.name, target(symbol)]).toSorted(byName));
  }
  // Properties built from a name, such as those of a controlled value, have no declaration at all.
  isOwn = ({ declarations }) =>
    !declarations.length || declarations.some(({ path }) => path.toLowerCase().startsWith(this.dist));

  /** The gaps in the comments of these entries. */
  undocumented(modules) {
    const exported = modules.flatMap((module) => Array.from(module)).filter(([, symbol]) => this.isOwn(symbol));
    return new Comments(this, exported).read();
  }
  /** One section for each own export, then one for each type they name that applications cannot import. */
  sections(exported, covered) {
    const lines = Array.from(exported).flatMap(([name, symbol]) => {
      if (!this.isOwn(symbol)) return [];
      if (isType(symbol)) return ["", name, ...this.typeLines(symbol), ...this.omitted(name, symbol)];
      // The props of a component are a type of their own, unless the component takes Mantine's.
      const props = exported.get(name + "Props");
      return props && this.isOwn(props) ? [] : ["", name, ...this.valueLines(symbol)];
    });
    const seen = new Set(covered);
    // The list grows while it is read, because these types can name others.
    for (const line of lines)
      for (const [name] of line.replaceAll(/"[^"]*"/g, "").matchAll(/\b[A-Z]\w*/g))
        for (const symbol of this.types.get(name) ?? [])
          if (!seen.has(symbol.id)) {
            seen.add(symbol.id);
            lines.push("", name + " (not exported)", ...this.typeLines(symbol));
          }
    return lines.slice(1);
  }
  /** Read the props of a component, without those of the element that it renders. */
  inherited(name, symbol, found) {
    const { checker, extractor } = this;
    const type = checker.getTypeOfSymbol(symbol);
    if (found.has(name)) return;
    const props = this.propsOf(type);
    if (!props) return;
    const collect = (label, taken) => {
      const all = extractor.properties([taken])[0];
      const isLook = (property) => declaredIn(property, [styleProps]);
      // Every component takes the props of a Box, such as `hiddenFrom`, so the Box is the one that lists them.
      const own = ["/components/", "/core/styles-api/", ...(label === "Box" ? ["/core/box/"] : [])];
      const others = all.filter((property) => !isLook(property) && declaredIn(property, own));
      const records = Array.from(extractor.describe(others).values());
      const looks = extractor.describe(all.filter(isLook)).size;
      // Our own components take none of them.
      if (!records.length && !looks) return;
      const entries = records.map((prop) => [prop.name, clean(prop.type)]).toSorted(byName);
      found.set(label, Object.fromEntries([...entries, ...(looks ? [[`${looks} style props`, ""]] : [])]));
      for (const prop of records) {
        const value = prop.value.getNonNullableType();
        if (prop.name.endsWith("Props") && !value.getCallSignatures().length) collect(`${label} ${prop.name}`, value);
      }
    };
    collect(name, props);
    for (const part of checker.getPropertiesOfType(type))
      if (/^[A-Z]/.test(part.name)) this.inherited(`${name}.${part.name}`, part, found);
  }
  propsOf(type) {
    const { checker } = this;
    const member = (of, key) => checker.getPropertiesOfType(of).find((property) => property.name === key);
    const parameter = (of) => checker.getSignaturesOfType(of, SignatureKind.Call)[0]?.getParameters()[0];
    // The entry for a theme has them for every element that the component can render.
    const extend = member(type, "extend");
    const input = extend && checker.getTypeOfSymbol(parameter(checker.getTypeOfSymbol(extend)));
    if (input) return checker.getTypeOfSymbol(member(input, "defaultProps")).getNonNullableType();
    const only = parameter(type);
    const props = only && checker.getTypeOfSymbol(only);
    // Without an entry, one that can render another element names them beside it: PolymorphicProps<C, Props>.
    const polymorphic = props?.getAliasSymbol()?.name.startsWith("Polymorphic");
    return polymorphic ? props.getAliasTypeArguments()[1] : props;
  }
  typeLines(symbol) {
    const { extractor } = this;
    const type = this.checker.getDeclaredTypeOfSymbol(symbol);
    const members = type.isUnionType() ? type.getTypes() : [type];
    const [properties] = extractor.properties([type]);
    // Strings have properties too, so a choice of values needs its text.
    if (!properties.length || !members.some((member) => member.isObjectType() || member.isIntersectionType()))
      return ["  " + clean(extractor.print([type], TypeFormatFlags.InTypeAlias)[0])];
    // Keep the shape of each member when a type is a choice between plain objects, such as the parts of a message.
    const shapes = members.length > 1 ? extractor.print(members) : [];
    if (shapes.length && shapes.every((text) => text.startsWith("{")))
      return shapes.map((text) => "  | " + clean(text));
    return propertyLines(extractor, properties.filter(this.isOwn), "  ");
  }
  /** The call signatures of a component or function. Its other members come from Mantine. */
  valueLines(symbol) {
    const type = this.checker.getTypeOfSymbol(symbol);
    const signatures = this.checker.getSignaturesOfType(type, SignatureKind.Call);
    const texts = signatures.map((item) =>
      this.checker.signatureToString(item, undefined, TypeFormatFlags.NoTruncation),
    );
    return (texts.length ? texts : this.extractor.print([type])).map((text) => "  " + clean(text));
  }
  /** The props of the Mantine component of the same name that a type based on it does not accept. */
  omitted(name, symbol) {
    const base = this.mantine.get(name);
    if (!base) return [];
    const types = [symbol, base].map((item) => this.checker.getDeclaredTypeOfSymbol(item));
    const [own, native] = this.extractor.properties(types);
    // Some components share only their name with one in Mantine.
    if (!own.some(({ declarations }) => declarations.some(({ path }) => path.includes("/@mantine/core/")))) return [];
    const accepted = new Set(Array.from(this.extractor.describe(own).values(), (property) => property.name));
    const missing = native.filter((property) => !accepted.has(property.name));
    // Nearly every component leaves out the same style props, so their number is enough.
    const isLook = (property) => declaredIn(property, [styleProps]);
    const looks = missing.filter(isLook).length;
    const names = missing.filter((property) => !isLook(property)).map((property) => property.name);
    const parts = [...names.toSorted(), ...(looks ? [`${looks} style props`] : [])];
    return parts.length ? ["  without " + parts.join(", ")] : [];
  }
}
const styleProps = "/core/box/style-props/";
/** Whether Mantine declares a property in one of these folders of its types. */
const declaredIn = ({ declarations }, folders) =>
  declarations.some(({ path }) => folders.some((folder) => path.toLowerCase().includes("/@mantine/core/lib" + folder)));
const isType = ({ flags }) => Boolean(flags & (SymbolFlags.TypeAlias | SymbolFlags.Interface));

/** Follows types into everything they are made of, and collects what the comments leave out. */
class Comments {
  missing = new Set();
  seen = new Set();
  visited = new Set();
  constructor(reader, exported) {
    this.reader = reader;
    this.checker = reader.checker;
    // Name a property after its type rather than after a function that takes it. The main entry repeats the others.
    this.queue = exported.toReversed().toSorted(([, a], [, b]) => Number(isType(b)) - Number(isType(a)));
    this.known = new Set(exported.map(([, { id }]) => id));
  }
  read() {
    // The list grows while it is read, because these types can name others that applications cannot import.
    for (const [name, symbol] of this.queue) {
      if (isType(symbol)) this.follow(this.checker.getDeclaredTypeOfSymbol(symbol), name);
      // The parts of a component, such as Modal.Title, are components too.
      else this.call(this.checker.getTypeOfSymbol(symbol), name);
    }
    return [...this.missing];
  }
  visit(type, path) {
    const symbol = type.getAliasSymbol() ?? type.getSymbol();
    // The compiler names a type without a name __type or __object.
    if (!symbol || symbol.name.startsWith("__")) return this.follow(type, path);
    // A type from elsewhere can lead back to itself, as ReactNode does.
    if (this.visited.has(type.id)) return;
    this.visited.add(type.id);
    const own = isType(symbol) && this.reader.types.get(symbol.name)?.includes(symbol);
    if (own && !this.known.has(symbol.id)) {
      this.known.add(symbol.id);
      this.queue.push([symbol.name, symbol]);
    }
    // Helpers such as Partial and Omit make a new object. Others, such as Promise and Map, hold what they are given.
    if (!own && type.isMappedType()) return this.properties(type, path);
    const given = type.isTypeReference() ? this.checker.getTypeArguments(type) : [];
    for (const argument of new Set([...type.getAliasTypeArguments(), ...given])) this.visit(argument, path);
  }
  follow(type, path) {
    if (type.isUnionType()) return type.getTypes().forEach((member) => this.visit(member, path));
    if (type.isConditionalType()) return this.visit(type.getTrueType(), path);
    if (type.isIntersectionType())
      // The properties of the others are those of the whole.
      for (const member of type.getTypes()) if (member.isConditionalType()) this.visit(member, path);
    if (!type.isIntersectionType() && !type.isObjectType()) return;
    if (this.checker.isTupleType(type)) return this.checker.getTypeArguments(type).forEach((t) => this.visit(t, path));
    this.properties(type, path);
    this.call(type, path);
  }
  call(type, path) {
    for (const signature of type.getCallSignatures()) {
      for (const parameter of signature.getParameters())
        // A parameter that is taken apart at once has no name.
        this.visit(this.checker.getTypeOfSymbol(parameter), `${path}(${parameter.name.replace(/^__\d+$/, "options")})`);
      this.visit(this.checker.getReturnTypeOfSignature(signature), path + "()");
    }
  }
  properties(type, path) {
    const { extractor, isOwn } = this.reader;
    for (const { valueType } of type.getIndexInfos()) this.visit(valueType, path);
    const [all] = extractor.properties([type]);
    const names = new Set(all.map(({ name }) => name));
    for (const [{ declarations }, property] of extractor.describe(all.filter(isOwn))) {
      const { name, required, comment, initial, value } = property;
      const label = path + "." + name;
      // Several types can share a property. Report it once, unless only one of them leaves it out.
      const place = declarations.map((node) => node.path + ":" + node.index).join() || label;
      const first = !this.seen.has(place);
      this.seen.add(place);
      if (first && !comment) this.missing.add(label + " has no description");
      // An application that sets one half of a pair, such as `value` and `defaultValue`, owns the state.
      const owned = names.has("default" + name[0].toUpperCase() + name.slice(1));
      if (!required && !initial && !owned && isChoice(value)) this.missing.add(label + " has no @default");
      if (first) this.visit(value, label);
    }
  }
}
/** Whether a value is a switch, a number or one of a few words. */
function isChoice(type) {
  const kinds = type.isUnionType() ? type.getTypes() : [type];
  return kinds.every(
    (kind) => kind.isLiteralType() || ["boolean", "number", "null", "undefined"].includes(kind.intrinsicName),
  );
}

function propertyLines(extractor, properties, prefix) {
  return Array.from(extractor.describe(properties).values())
    .toSorted((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap(({ name, required, type, value }) => {
      const label = prefix + name + (required ? "" : "?");
      // One line for each label of a component, so that a review shows which one changed.
      const object = value.getNonNullableType();
      if (object.isObjectType() && /^(Partial<)?\{[^]*\}>?$/.test(type))
        return propertyLines(extractor, extractor.properties([object])[0], label + ".");
      return [label + ": " + clean(type)];
    });
}
// The compiler names types from other files by their absolute path.
const clean = (text) => text.replaceAll(/import\("[^"]*"\)\./g, "");
