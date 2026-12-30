import type { AriaAttributes, HTMLAttributes, Ref } from "react";

/**
 * Attributes an original component accepts for its outer element. Deliberately narrow, so that a component's own
 * `title` or `onChange` never clashes with an event or attribute of the element.
 */
export type RootProps<E extends HTMLElement = HTMLElement> = Pick<HTMLAttributes<E>, "className" | "style" | "id"> &
  AriaAttributes & { [key: `data-${string}`]: string | number | boolean | undefined } & {
    /** Receives the outer element. */
    ref?: Ref<E> | undefined;
  };

/**
 * Join the caller's class after the component's own, so that application CSS can select either. Undefined values are
 * left out, because they would erase a default such as `aria-keyshortcuts` that the component sets before these props.
 */
export function rootProps<P extends { className?: string | undefined }>(own: string, rest: P) {
  const given = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined)) as P;
  return { ...given, className: rest.className ? own + " " + rest.className : own };
}

// The first part leaves out undefined values for the same reason.
function split<P extends object>(props: P, pattern: RegExp): [taken: AriaAttributes, rest: P] {
  const taken: Record<string, unknown> = {};
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (!pattern.test(key)) rest[key] = value;
    else if (value !== undefined) taken[key] = value;
  }
  return [taken, rest as P];
}
/** Take out every ARIA attribute, for a component whose named element is not its root. */
export const splitAria = <P extends object>(props: P) => split(props, /^aria-/);
/**
 * Take out the attributes of the outer element. Applications spread a whole session or a message on a component, and
 * messages come from servers. What is left can hold more than the component knows, and none of that belongs on the page.
 */
export const splitRoot = <E extends HTMLElement, P extends RootProps<E>>(props: P) =>
  split(props, /^(className|style|id|ref)$|^(aria|data)-/) as unknown as [root: RootProps<E>, own: P];
/**
 * Take out the attributes that name an element. ARIA forbids them on an element without a role, so a component whose
 * root can lack one decides where they go.
 */
export const splitNames = <P extends object>(props: P) =>
  split(props, /^aria-(label|labelledby|roledescription|braille\w+)$/);
/** Props for a root without a role. A name turns it into a group, which keeps everything inside it readable. */
export function groupProps<P extends { className?: string | undefined }>(own: string, rest: P) {
  const [names, root] = splitNames(rest);
  return { ...rootProps(own, root), ...(Object.keys(names).length ? { role: "group", ...names } : {}) };
}
/** Name an element by its heading unless the caller supplies a name. A heading would win over a plain aria-label. */
export function headedBy(id: string | undefined, aria: AriaAttributes): AriaAttributes {
  return { ...(id && aria["aria-label"] === undefined ? { "aria-labelledby": id } : {}), ...aria };
}
