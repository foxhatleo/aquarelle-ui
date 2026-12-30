import { Anchor, Button, EmptyState, Stack, Text, TextInput, Title } from "@aquarelle-ui/react";
import type { Meta } from "@storybook/react-vite";
import { use, useRef, useState } from "react";

import inventory from "./catalog/inventory.json";
import { pageUrl, withGlobals } from "./catalog/links";
import { inlineCode } from "./catalog/reference";
import { Settings } from "./catalog/settings";
import { Chapter } from "./reference";

const metas = import.meta.glob<Meta>("./components/*.stories.tsx", { import: "default" });

/** The description on each component's own page, by name. */
export async function loadDescriptions(): Promise<Record<string, string>> {
  const pages = await Promise.all(Object.values(metas).map((load) => load()));
  return Object.fromEntries(pages.map(({ parameters }) => [parameters?.catalog.name, parameters?.catalog.description]));
}

const aliases: Record<string, string[]> = inventory.aliases;

export function ComponentIndex({ descriptions }: { descriptions: Record<string, string> }) {
  const globals = use(Settings);
  const field = useRef<HTMLInputElement>(null);
  const [query, search] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (name: string) => {
    const text = [name, ...(aliases[name] ?? []), descriptions[name]].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const groups = Object.entries(inventory.groups)
    .map(([title, names]) => [title, names.filter(matches)] as const)
    .filter(([, names]) => names.length);
  const count = groups.flatMap(([, names]) => names).length;
  return (
    <Chapter
      section="Start here"
      title="Component index"
      description="Search by name, by purpose or by the name another library uses, such as toast or spinner."
    >
      <Stack gap="xl">
        <Stack gap="xs">
          <TextInput
            ref={field}
            type="search"
            label="Find a component"
            value={query}
            onChange={(event) => search(event.currentTarget.value)}
          />
          <Text component="output" c="text-muted">
            {count} {count === 1 ? "component" : "components"}
          </Text>
        </Stack>
        {groups.map(([title, names]) => (
          <section key={title}>
            <Title order={2} size="h4">
              {title}
            </Title>
            <ul className="component-list">
              {names.map((name) => (
                <li key={name}>
                  <Anchor target="_top" href={withGlobals(pageUrl(name), globals)}>
                    {name}
                  </Anchor>
                  <div>
                    <Text>{inlineCode(descriptions[name] ?? "")}</Text>
                    {aliases[name] && (
                      <Text component="span" c="text-muted">
                        Also called {aliases[name].join(" or ")}
                      </Text>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!count && (
          <EmptyState
            order={2}
            title="No component matches"
            action={
              <Button
                variant="default"
                onClick={() => {
                  search("");
                  field.current?.focus();
                }}
              >
                Clear search
              </Button>
            }
          >
            Try a shorter word, or ask for the task, such as upload or navigation.
          </EmptyState>
        )}
      </Stack>
    </Chapter>
  );
}
