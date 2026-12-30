import type { CodeToken } from "./tokens.js";

export type Tone = Exclude<NonNullable<CodeToken["tone"]>, "addition" | "deletion">;

/**
 * The tone of each TextMate scope. The longest matching name wins, so a tone can take a part of another one back. Signs
 * and punctuation stay plain, because color on all of them would leave no word that stands out.
 */
const scopes: Record<Exclude<Tone, "comment">, readonly string[]> = {
  plain: [
    "keyword.operator",
    "storage.type.function.arrow",
    // Code inside a string, up to the scopes of that code.
    "meta.template.expression",
    "meta.embedded",
    "meta.interpolation",
    "storage.type.format.python",
    // The parts of a path to import are neither keywords nor types.
    "storage.modifier.import",
    "storage.modifier.package",
    "entity.name.type.namespace",
    "entity.name.type.package",
    // Every word and option after a command.
    "string.unquoted.argument.shell",
    "constant.other.option",
  ],
  keyword: [
    "keyword",
    "storage",
    "keyword.type.go",
    "keyword.operator.expression",
    "keyword.operator.logical.python",
    "keyword.operator.logical.ruby",
    "keyword.operator.new",
    "keyword.operator.sizeof",
    "keyword.operator.wordlike",
    "markup.heading",
  ],
  string: [
    "string",
    "string.regexp constant",
    "string.regexp keyword",
    "string.regexp keyword.operator",
    "string.quoted.double.php keyword.operator",
    "storage.type.string.python",
    "constant.language.symbol",
    "markup.inline.raw",
  ],
  number: [
    "constant.language",
    "constant.numeric",
    "constant.other.color",
    "keyword.other.unit",
    "storage.type.numeric.bigint",
  ],
  function: [
    "entity.name.command",
    "entity.name.function",
    "entity.other.attribute",
    "markup.underline.link",
    "punctuation.definition.annotation",
    "storage.modifier.attribute.swift",
    "storage.type.annotation",
    "support.function",
  ],
  property: [
    "constant.language.symbol.hashkey",
    "entity.name.tag.yaml",
    "entity.other.attribute-name",
    "support.type.property-name",
    "variable.argument.css",
    "variable.css",
  ],
  type: [
    "entity.name.type",
    "entity.other.inherited-class",
    "keyword.other.type",
    "keyword.type",
    "punctuation.definition.lifetime",
    "storage.type.boolean.go",
    "storage.type.built-in",
    "storage.type.byte.go",
    "storage.type.error.go",
    "storage.type.generic",
    "storage.type.java",
    "storage.type.numeric",
    "storage.type.primitive",
    "storage.type.rune.go",
    "storage.type.sql",
    "storage.type.string.go",
    "support.class",
    "support.type",
    "variable.language.generic-parameter",
  ],
  tag: [
    "entity.name.tag",
    "entity.other.attribute-name.class.css",
    "entity.other.attribute-name.id.css",
    "entity.other.attribute-name.pseudo-class.css",
    "entity.other.attribute-name.pseudo-element.css",
  ],
};
const own = Object.entries(scopes) as [Tone, readonly string[]][];
const names = own.flatMap(([, found]) => found);
/** A comment has one tone, whatever tags and types it mentions. */
const rules = [...own, ["comment", ["comment", ...names.map((name) => "comment " + name)]] as const];

// The library resolves scopes into the colors of a theme. This one numbers the tones, so no color of it is ever shown.
const colorOf = (index: number) => "#" + String(index).padStart(6, "0");
export const theme = {
  name: "tones",
  type: "light" as const,
  settings: [
    { settings: { foreground: colorOf(0), background: colorOf(0) } },
    ...rules.map(([, scope], index) => ({ scope: [...scope], settings: { foreground: colorOf(index) } })),
  ],
};
export const toneOf = (color: string | undefined): Tone => rules[Number(color?.slice(1))]?.[0] ?? "plain";
