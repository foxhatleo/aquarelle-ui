import { Fragment, useState } from "react";

import { limitation } from "./controls";
import { recommended } from "./gallery";
import { definitionOf, fieldsFor, groupsFor, partsOf, typesFor, type Definition, type Field } from "./props";

/** The props of an example, and the names that it sets or logs in the order it lists them. */
export interface Demo {
  args: Record<string, unknown>;
  names: string[];
}

// Preserve explicit inline code in the authored guidance and declaration comments.
export function inlineCode(text: string) {
  return text.split(/(`[^`\n]+`)/).map((part, i) => (i % 2 ? <code key={i}>{part.slice(1, -1)}</code> : part));
}

const anchor = (type: string) => "type-" + type;
/** The text of a type, with a link to each definition below. */
function TypeText({ text, linked }: { text: string; linked: boolean }) {
  return (
    <code>
      {partsOf(text).map((part, i) =>
        linked && i % 2 && definitionOf(part) ? (
          // The preview opens other links in the manager.
          <a key={i} href={"#" + anchor(part)} target="_self" onClick={() => reveal(part)}>
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </code>
  );
}
function reveal(type: string) {
  const details = document.getElementById(anchor(type));
  if (details instanceof HTMLDetailsElement) details.open = true;
}
const fromMantine = ["transparent", "white"];
/** The accepted values, unless the type spells them out. Variants have an order that the type does not show. */
function Values({ field: { name, type, options = [] } }: { field: Field }) {
  if (name !== "variant" && options.every((value) => type.includes(JSON.stringify(value)))) return null;
  const rank = (value: unknown) => recommended.findIndex((variant) => variant === value) + 1 || recommended.length + 1;
  const mantine = name === "variant" ? options.filter((value) => (fromMantine as unknown[]).includes(value)) : [];
  const own = options.filter((value) => !mantine.includes(value)).toSorted((a, b) => rank(a) - rank(b));
  const chips = (values: typeof options) => values.map((value) => <code key={value}>{value}</code>);
  return (
    <>
      <p className="values">{chips(own)}</p>
      {mantine.length > 0 && <p className="values">Inherited from Mantine {chips(mantine)}</p>}
    </>
  );
}
function FieldRow({ field, demo }: { field: Field; demo?: Demo | undefined }) {
  // Say why Playground offers no editor if nothing else explains the prop.
  const note = field.description ?? (demo && limitation(field, demo.args[field.name]));
  return (
    <tr>
      <th scope="row">
        <code>{field.name}</code>
        {field.required && <span>Required</span>}
      </th>
      <td>
        <TypeText text={field.type} linked={field.origin === "aquarelle"} />
        <Values field={field} />
        {field.initial && (
          <p>
            {field.themed ? "Aquarelle default" : "Default"} <code>{field.initial}</code>
          </p>
        )}
        {note && <p>{inlineCode(note)}</p>}
      </td>
    </tr>
  );
}
function FieldTable({ title, items, demo }: { title: string; items: Field[]; demo?: Demo | undefined }) {
  return (
    <table aria-label={title}>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Type and usage</th>
        </tr>
      </thead>
      <tbody>
        {items.map((field) => (
          <FieldRow demo={demo} key={field.name} field={field} />
        ))}
      </tbody>
    </table>
  );
}
function FieldGroup({
  title,
  items,
  demo,
  expanded,
}: {
  title: string;
  items: Field[];
  demo: Demo;
  expanded: boolean;
}) {
  const [open, toggle] = useState(expanded);
  return (
    <details open={open} onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>
        {title} <span>{items.length}</span>
      </summary>
      {open && <FieldTable title={title} items={items} demo={demo} />}
    </details>
  );
}
function TypeGroup({ name, definition }: { name: string; definition: Definition }) {
  const [open, toggle] = useState(false);
  const { description, entry, fields, shapes, forms } = definition;
  return (
    <details id={anchor(name)} open={open} onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>{name}</summary>
      {open && (
        <>
          {description && <p>{inlineCode(description)}</p>}
          <p>
            {entry ? (
              <>
                Import it from <code>{entry}</code>.
              </>
            ) : (
              "Not exported. TypeScript infers it from the prop."
            )}
          </p>
          {fields && <FieldTable title={name} items={fields} />}
          {shapes?.map((items, i) => (
            <Fragment key={i}>
              {i > 0 && <p>or</p>}
              <FieldTable title={`${name}, shape ${i + 1} of ${shapes.length}`} items={items} />
            </Fragment>
          ))}
          {forms?.map((form) => (
            <p dir="ltr" key={form}>
              <TypeText text={form} linked />
            </p>
          ))}
        </>
      )}
    </details>
  );
}
/** Define the types of this package that the props of these components name. */
export function Types({ components }: { components: string[] }) {
  const types = typesFor(components);
  return (
    types.length > 0 && (
      <section className="guide-types">
        <h2>Types</h2>
        <div className="reference">
          {types.map(([name, definition]) => (
            <TypeGroup key={name} name={name} definition={definition} />
          ))}
        </div>
      </section>
    )
  );
}
export function Reference({ name, demo }: { name: string; demo: Demo }) {
  const [query, change] = useState("");
  const search = query.trim().toLowerCase();
  const groups = groupsFor(name, demo.names)
    .map(([title, items]) => [title, items.filter((f) => f.name.toLowerCase().includes(search))] as const)
    .filter(([, items]) => items.length);
  const inherited = groups.flatMap(([title]) => (/^(Style|Native) /.test(title) ? title.toLowerCase() : []));
  return (
    <div className="reference">
      {fieldsFor(name).length > 12 && (
        <input
          type="search"
          aria-label={"Filter " + name + " props"}
          placeholder="Find a prop…"
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      )}
      {!groups.length && <p>No matching props.</p>}
      {groups.map(([title, items]) => (
        <Fragment key={title + !!search}>
          <FieldGroup title={title} items={items} expanded={!!search || title === "Props"} demo={demo} />
          {title === "Props" && !search && inherited.length > 0 && <p>Also accepts {inherited.join(" and ")}.</p>}
        </Fragment>
      ))}
    </div>
  );
}
