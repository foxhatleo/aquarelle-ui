import { ArrowRightIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react";
import type { StoryObj } from "@storybook/react-vite";

import type { Field } from "./props";

export type Editor = NonNullable<NonNullable<StoryObj<{ field: unknown }>["argTypes"]>["field"]>;

const elements = [
  "button",
  "a",
  "div",
  "span",
  "section",
  "article",
  "p",
  "strong",
  "aside",
  "header",
  "footer",
  "nav",
  "figure",
  "li",
  "label",
  "time",
  "output",
];
/** What shows for each choice of an icon. */
export const icons = { None: null, Plus: PlusIcon, Arrow: ArrowRightIcon, Check: CheckIcon };

/** The development server sends a list that two arguments share only once, so each gets its own. */
export const choice = (options: readonly unknown[]): Editor => ({ control: "select", options: [...options] });

const number = /^(number|NumberInputNumericType|NumberInputValue<.*)$/;
// Types from csstype, such as Width<string | number>, are split at their bar.
const text =
  /^(string|ReactNode|Primitive|MantineSpacing|MantineSize|TitleSize|HTMLInputAutoCompleteAttribute|null|undefined|`.*`|"[^"]*"|\w+<string|number>)$/;

/**
 * The editor of a prop, or undefined if only code can supply its value. Every editor starts from an empty value, such
 * as {} for an object, so offer one only when the component can render that.
 */
export function editorFor({ name, type, options, required }: Field, initial: unknown): Editor | undefined {
  if (name === "children") return typeof initial === "string" ? { control: "text" } : undefined;
  // The example fills in a required prop that it does not pass on, such as the value that joins a tab to its panel.
  if (required && initial === undefined) return undefined;
  if (name === "component") return choice(elements);
  if (name === "leftSection" || name === "rightSection") return choice(Object.keys(icons));
  if (/^(style|classNames)$/.test(name) || type.startsWith("StyleProp<")) return { control: "object" };
  // Leave out functions. A label that is text or a function can still be edited as text.
  const values = type.replaceAll(/\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, "");
  if (values.includes("=>")) return undefined;
  let kinds = values.split("|").flatMap((kind) => kind.trim() || []);
  // A value that is a string or several can be edited as one string.
  if (kinds.includes("string")) kinds = kinds.filter((kind) => !kind.endsWith("string[]"));
  if (!kinds.length) return undefined;
  const boolean = kinds.includes("boolean");
  if (options) return choice([...options, ...(boolean ? [true, false] : [])]);
  if (boolean) return { control: "boolean" };
  if (typeof initial === "number" || kinds.every((kind) => number.test(kind))) return { control: "number" };
  if (typeof initial === "string" || kinds.every((kind) => text.test(kind) || number.test(kind)))
    return { control: "text" };
  if (Array.isArray(initial))
    return { control: "object", type: { name: "array", value: { name: "other", value: "" } } };
  if (initial && typeof initial === "object") return { control: "object" };
  return undefined;
}

/** Why Playground offers no editor. */
export function limitation(field: Field, initial: unknown) {
  if (editorFor(field, initial)) return undefined;
  const { name, type } = field;
  if (name === "children")
    return "The example supplies the child structure. Compose these children in JSX as shown in the source.";
  if (name === "key" || /ref$/i.test(name)) return "React manages identity and references in code.";
  if (name === "dangerouslySetInnerHTML") return "Use a trusted HTML source in application code.";
  if (name.startsWith("__")) return "Reserved for internal styling.";
  if (/^on[A-Z]/.test(name)) return "Callback. See Actions for the events used by this example.";
  if (field.required) return "The example supplies this value in code.";
  if (/=>|^FC<|Component\b/.test(type)) return "Provide a function or component in code.";
  return "Provide this value in code.";
}
