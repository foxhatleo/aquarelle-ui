import type { StoryObj } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";

import { editorFor, icons, limitation, type Editor } from "./controls";
import { fieldsFor, groupsFor, hostOf, snippetFor } from "./props";

type Values = Record<string, unknown>;
type Update = (next: Values) => void;
/** What one component needs beyond its types. Its story passes this. */
export interface Preset {
  /** Editors for values that Storybook cannot build, such as a choice of sample files. */
  controls?: Record<string, Editor>;
  /** Turn the edited arguments into props. Return a `key` to mount the example again when that changes. */
  adapt?: (props: Values, update: Update) => Values;
  /** Props that keep the value of their control. An event reports something else, such as a measurement. */
  observe?: string[];
}
const links = ["href", "target", "download", "rel", "hrefLang", "referrerPolicy", "ping"];
// The events that report a new value, by the prop that holds it. The first one that the example logs applies.
const paired: Record<string, string[]> = {
  value: ["onChange"],
  checked: ["onChange"],
  opened: ["onOpenedChange", "onChange"],
  visible: ["onVisibleChange", "onVisibilityChange"],
  active: ["onActiveChange"],
  expanded: ["onExpandedChange"],
  searchValue: ["onSearchChange"],
  dropdownOpened: ["onDropdownChange"],
  draft: ["onDraftChange"],
  attachments: ["onAttachmentsChange"],
  wrap: ["onWrapChange"],
  query: ["onQueryChange"],
  selection: ["onSelectionChange"],
  search: ["onSearchChange"],
  size: ["onSizeChange"],
};

function controls(component: string, initial: Values, demo: string[], log: string[], preset: Preset) {
  const argTypes: Record<string, Editor> = {};
  const fields = groupsFor(component, demo).flatMap(([title, items]) => items.map((field) => ({ ...field, title })));
  for (const field of fields) {
    const { name, title, type, description, initial: defaultValue } = field;
    argTypes[name] = {
      ...(editorFor(field, initial[name]) ?? { control: false }),
      description: description || limitation(field, initial[name]) || type,
      table: {
        category: title,
        type: { summary: type },
        ...(defaultValue ? { defaultValue: { summary: defaultValue } } : {}),
        // The preview shows these again in a named state that sets them.
        disable: title !== "Props" && !log.includes(name),
      },
      ...preset.controls?.[name],
    };
  }
  const keys = new Set(Object.keys(argTypes));
  if (keys.has("className"))
    argTypes.dataAttributes = {
      control: "object",
      description: "String values keyed by `data-*` attribute.",
      table: { category: "Native attributes" },
    };
  if (keys.has("component") && !keys.has("href")) {
    for (const name of links)
      argTypes[name] = { control: "text", if: { arg: "component", eq: "a" }, table: { category: "Native attributes" } };
  }
  return argTypes;
}

/** Fit a choice to the current mode of a group, which takes a list or a single value. */
export function matchMultiple(props: Values) {
  const next = { ...props };
  for (const field of ["value", "defaultValue"]) {
    const value = props[field];
    if (value === undefined) continue;
    if (props.multiple && !Array.isArray(value)) next[field] = value === null ? [] : [value];
    if (!props.multiple && Array.isArray(value)) next[field] = value[0] ?? null;
  }
  return next;
}

function call(callback: unknown, ...values: unknown[]) {
  if (typeof callback === "function") callback(...values);
}
/** Replace the choices that stand for something else, and keep links from leaving the example. */
function resolve(component: string, args: Values) {
  const { dataAttributes, ...props } = args;
  for (const [key, value] of Object.entries(dataAttributes ?? {}))
    if (/^data-[\w-]+$/.test(key)) props[key] = String(value);
  for (const side of ["leftSection", "rightSection"]) {
    const icon = props[side];
    if (typeof icon !== "string" || !(icon in icons)) continue;
    const Icon = icons[icon as keyof typeof icons];
    // An arrow points along the text.
    const style = icon === "Arrow" ? { scale: "var(--aq-inline-sign, 1) 1" } : {};
    props[side] = Icon && <Icon weight="bold" size={16} style={style} aria-hidden />;
  }
  if (props.component !== "a" && !fieldsFor(component).some((f) => f.name === "href"))
    for (const key of links) delete props[key];
  if (props.component === "a" || hostOf(component) === "Anchor")
    props.onClick = (event: MouseEvent) => {
      event.preventDefault();
      call(args.onClick, event);
    };
  return props;
}
/** Give the example the values of the controls, and the controls the values that its events report. */
function connect(props: Values, update: Update, observe: string[] = []) {
  const owners: string[] = [];
  for (const [key, events] of Object.entries(paired)) {
    const setter = events.find((event) => typeof props[event] === "function");
    if (props[key] === undefined || !setter || observe.includes(key)) continue;
    const callback = props[setter];
    props["default" + key.charAt(0).toUpperCase() + key.slice(1)] = undefined;
    owners.push(key);
    props[setter] = (...values: unknown[]) => {
      const [first] = values;
      const target =
        first && typeof first === "object" && "currentTarget" in first
          ? (first.currentTarget as HTMLInputElement)
          : null;
      call(callback, ...values);
      update({ [key]: target ? (key === "checked" ? target.checked : target.value) : first });
    };
  }
  return owners;
}

export function story(
  name: string,
  Example: ComponentType<never>,
  initial: Values = {},
  events: string[] = [],
  preset: Preset = {},
): StoryObj<Values> {
  const callbacks = fieldsFor(name)
    .filter((f) => /^on[A-Z]/.test(f.name) && f.origin !== "native" && f.type.includes("=>"))
    .map((f) => f.name);
  const demo = [...Object.keys(initial), ...events];
  const log = [...new Set([...events, ...callbacks])];
  const spy = (event: string) => {
    const callback = initial[event];
    return fn(typeof callback === "function" ? (callback as () => unknown) : undefined).mockName(event);
  };
  const code = snippetFor(name);
  return {
    args: { ...initial, ...Object.fromEntries(log.map((event) => [event, spy(event)])) },
    argTypes: controls(name, initial, demo, log, preset),
    parameters: {
      catalog: { demo },
      // Storybook reads the story file for its Code tab, where it finds this function instead of the component.
      ...(code ? { docs: { source: { code, language: "tsx" } } } : {}),
      controls: { sort: "none" },
    },
    render: function Render(args) {
      const [, update] = useArgs();
      const resolved = resolve(name, args);
      const { key, ...props } = preset.adapt?.(resolved, update) ?? resolved;
      const owners = connect(props, update, preset.observe);
      // A new default, mode or element needs a new instance.
      const reset = Object.entries(args).filter(([arg]) => /^default|^(multiple|component)$/.test(arg));
      return createElement(Example as ComponentType<Values>, {
        ...props,
        key: JSON.stringify([owners, reset, key]),
      });
    },
  };
}
