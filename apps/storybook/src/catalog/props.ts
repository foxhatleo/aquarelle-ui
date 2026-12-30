export interface Field {
  name: string;
  type: string;
  /** Who declares it: this package, a Mantine component or its style, styling and root element props, or React. */
  origin: "aquarelle" | "component" | "style" | "styling" | "root" | "native";
  description?: string;
  required?: boolean;
  initial?: string;
  /** The theme of Aquarelle sets the default. */
  themed?: boolean;
  options?: (string | number)[];
}
/** A type of this package. It has members, a choice of shapes, literal values or the text of its forms. */
export interface Definition {
  description?: string;
  /** Applications import it from here. */
  entry?: string;
  fields?: Field[];
  /** The members of each object that the type allows. */
  shapes?: Field[][];
  options?: string[];
  forms?: string[];
}
type Catalog = {
  usage: Record<string, string>;
  index: Record<string, number[]>;
  fields: Field[];
  types: Record<string, Definition>;
};
// Produced from the public declarations before dev, build and typecheck. Repeated
// inherited props share records instead of shipping a separate copy for each page.
const [catalog] = Object.values(
  import.meta.glob<Catalog>("../../.cache/props.json", { eager: true, import: "default" }),
);
/** The typechecked example of a component with its own page. Parts have none. */
export function snippetFor(name: string) {
  return catalog?.usage[name];
}
export function usageFor(name: string) {
  const usage = snippetFor(name);
  if (!usage) throw Error("Missing usage for " + name);
  return usage;
}
export function fieldsFor(name: string): Field[] {
  const indices = catalog?.index[name];
  if (!catalog || !indices) throw Error("Missing prop inventory for " + name);
  return indices.map((i) => catalog.fields[i]!);
}
// React declares these for the element that a component renders, and so leaves them among its many other attributes.
// They matter as much as the props of the component itself.
const input =
  "value defaultValue disabled readOnly required placeholder type name autoComplete min max step maxLength multiple";
const attributes: Record<string, string> = {
  Input: input,
  TextArea: input,
  Select: input,
  Button: "disabled type href target",
  Anchor: "disabled type href target",
  FieldSet: "disabled",
};
/** The kind of element that takes the native attributes of a component, such as Input for HTMLInputElement. */
export function hostOf(name: string) {
  const handler = fieldsFor(name).find((f) => f.origin === "native" && /HTML\w+Element/.test(f.type));
  return handler?.type.match(/HTML(\w*)Element/)?.[1] ?? "";
}
/** The state that a component can keep itself: the prop for its start, the prop that replaces it and its event. */
export function stateOf(component: string, demo: string[]) {
  const fields = fieldsFor(component);
  // React lists defaultValue for every element, but only a field uses it.
  const isField = ["Input", "TextArea", "Select"].includes(hostOf(component));
  const field = demo.includes("defaultChecked") ? "defaultChecked" : "defaultValue";
  const own = fields.filter((f) => f.origin !== "native").map((f) => f.name);
  const known = isField ? [...own, field, "value", "checked", "onChange"] : own;
  for (const initial of [field, ...own.filter((name) => /^default[A-Z]/.test(name))]) {
    const name = initial.slice("default".length);
    const value = name.charAt(0).toLowerCase() + name.slice(1);
    const event = ["on" + name + "Change", "onChange"].find((handler) => known.includes(handler));
    if (event && known.includes(initial) && known.includes(value)) return { initial, value, event };
  }
  return undefined;
}
/**
 * Name the group of a prop. The names that the example sets or logs come first, such as a native event. They also tell
 * a switch from a text field, which React allows to be checked too.
 */
function groupOf({ name, origin }: Field, host: string, demo: string[]) {
  if (demo.includes(name) || name === "variant" || name === "children") return "Props";
  if (origin === "native") {
    const main = attributes[host]?.split(" ").includes(name) || (name === "checked" && demo.includes("defaultChecked"));
    return main ? "Props" : "Native attributes";
  }
  if (origin === "style") return "Style props";
  if (origin === "styling" || name.startsWith("__")) return "Styling";
  return /^on[A-Z]/.test(name) ? "Events" : "Props";
}
const groups = ["Props", "Events", "Style props", "Styling", "Native attributes"] as const;
/**
 * The props of a component in groups. Each starts with what is required, followed by the names that the example sets or
 * logs in its own order. The rest keeps the order of the declaration.
 */
export function groupsFor(component: string, demo: string[]) {
  const host = hostOf(component);
  const rank = ({ name }: Field) => (demo.includes(name) ? demo.indexOf(name) : demo.length);
  const fields = fieldsFor(component).toSorted(
    (a, b) => Number(!!b.required) - Number(!!a.required) || rank(a) - rank(b),
  );
  const members = Map.groupBy(fields, (field) => groupOf(field, host, demo));
  return groups.flatMap((title) => {
    const items = members.get(title);
    return items ? [[title, items] as const] : [];
  });
}

/** Split the text of a type at the names in it. Every second part is a name, or a literal that could contain one. */
export const partsOf = (type: string) => type.split(/("[^"]*"|\b[A-Z]\w*)/);
/** The definition of a type, except for literal values, which the row of a prop lists itself. */
export function definitionOf(name: string) {
  const definition = catalog && Object.hasOwn(catalog.types, name) ? catalog.types[name] : undefined;
  return definition?.options ? undefined : definition;
}
/** The style prop of a building block that takes a color role by its name, if there is one. */
export function colorProp(role: string) {
  const takes = (type: string) => catalog?.types[type]?.options?.includes(role);
  if (takes("TextColor")) return `c="${role}"`;
  if (takes("SurfaceColor")) return `bg="${role}"`;
  return catalog?.types.LineStyle?.forms?.some((form) => form.includes(`solid ${role}\``))
    ? `bd="1px solid ${role}"`
    : undefined;
}
/** The types that the props of these components name, and those that the definitions name in turn. */
export function typesFor(components: string[]) {
  const texts = components.flatMap(fieldsFor).flatMap((field) => (field.origin === "aquarelle" ? field.type : []));
  const found = new Map<string, Definition>();
  // The list grows while it is read.
  for (const text of texts)
    for (const name of partsOf(text)) {
      const definition = definitionOf(name);
      if (!definition || found.has(name)) continue;
      found.set(name, definition);
      const { forms = [], shapes = [], fields = [] } = definition;
      texts.push(...forms, ...[...shapes.flat(), ...fields].map((field) => field.type));
    }
  return [...found];
}
