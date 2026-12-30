import { Button, Group, Menu, Paper, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";

import { openMenu, activateItem } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./menu";

export default {
  title: "Components/Overlays/Menu",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Menu",
      Example,

      description: "Collect secondary actions behind a single trigger.",
      guidance: "Start each item with a verb. Put an item that deletes something last and give it the `danger` color.",
      accessibility:
        "Use a button as the target. Arrow keys move between items. Escape closes the menu and returns focus to the button.",
      alternatives: {
        Select: "people choose a value for a form",
        Popover: "the panel holds text or fields",
        CommandPalette: "the actions belong to the whole app",
      },
      pair: {
        do: 'Group the actions, and put "Delete notes" last in the danger color.',
        avoid: "Hiding the main action of the page. Give it a button that stays in view.",
      },
      related: ["Popover", "CommandPalette", "ConfirmDialog"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Menu", Example, defaults, ["onChange", "onOpen", "onClose"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: openMenu };

export const MenuDivider = {
  ...story(
    "MenuDivider",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Collection</Menu.Label>
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Divider {...props} />
          <Menu.Item>Archive</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "MenuDivider",
  tags: ["!dev"],
};
export const MenuDropdown = {
  ...story(
    "MenuDropdown",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown {...props}>
          <Menu.Label>Collection</Menu.Label>
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Divider />
          <Menu.Item>Archive</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "MenuDropdown",
  tags: ["!dev"],
};
export const MenuItem = {
  ...story(
    "MenuItem",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Collection</Menu.Label>
          <Menu.Item {...props} />
          <Menu.Divider />
          <Menu.Item>Archive</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    { children: "Edit notes" },
    ["onClick"],
  ),
  name: "MenuItem",
  tags: ["!dev"],
};
export const Danger = {
  ...story(
    "MenuItem",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Divider />
          <Menu.Item {...props} />
        </Menu.Dropdown>
      </Menu>
    ),
    { children: "Delete notes", color: "danger" },
    ["onClick"],
  ),
};
export const MenuLabel = {
  ...story(
    "MenuLabel",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label {...props} />
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Divider />
          <Menu.Item>Archive</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    { children: "Collection" },
    [],
  ),
  name: "MenuLabel",
  tags: ["!dev"],
};
export const MenuTarget = {
  ...story(
    "MenuTarget",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target {...props}>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Collection</Menu.Label>
          <Menu.Item>Edit notes</Menu.Item>
          <Menu.Divider />
          <Menu.Item>Archive</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "MenuTarget",
  tags: ["!dev"],
};
function ActionTrigger(props: ComponentProps<typeof Button>) {
  return (
    <Button {...props} aria-haspopup="dialog">
      More actions
    </Button>
  );
}
function ActionSearch(props: Record<string, unknown>) {
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState("");
  const results = ["Edit notes", "Archive", "Export CSV"].filter((label) =>
    label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    // Keep search and empty feedback outside the menu of matching actions.
    <Menu onClose={() => setQuery("")}>
      <Menu.Target>
        <ActionTrigger />
      </Menu.Target>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A popover is not a native dialog. */}
      <Menu.Dropdown renderRoot={(root) => <div {...root} role="dialog" aria-orientation={undefined} />}>
        <Menu.Search
          aria-label="Search actions"
          {...props}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
        {!!results.length && (
          <div role="menu" aria-label="Matching actions">
            {results.map((label) => (
              <Menu.Item key={label} onClick={() => setSelection(label)}>
                {label}
              </Menu.Item>
            ))}
          </div>
        )}
        {!results.length && (
          <Menu.Label>
            <output>No matching actions</output>
          </Menu.Label>
        )}
      </Menu.Dropdown>
      {selection && <output>Selected {selection}</output>}
    </Menu>
  );
}
export const MenuSearch = {
  ...story("Menu.Search", ActionSearch, { placeholder: "Search actions" }, []),
  name: "Menu.Search",
  tags: ["!dev"],
};
export const MenuSub = {
  ...story(
    "Menu.Sub",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Sub {...props}>
            <Menu.Sub.Target>
              <Menu.Sub.Item>Share</Menu.Sub.Item>
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown>
              <Menu.Item>Copy link</Menu.Item>
            </Menu.Sub.Dropdown>
          </Menu.Sub>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "Menu.Sub",
  tags: ["!dev"],
};
export const Folders: StoryObj = {
  render: () => (
    <Menu>
      <Menu.Target>
        <Button>More actions</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Sub>
          <Menu.Sub.Target>
            <Menu.Sub.Item>Move to folder</Menu.Sub.Item>
          </Menu.Sub.Target>
          <Menu.Sub.Dropdown>
            {["Birds", "Dunes", "Harbour", "Reef", "Salt marsh", "Tides"].map((folder) => (
              <Menu.Item key={folder}>{folder}</Menu.Item>
            ))}
          </Menu.Sub.Dropdown>
        </Menu.Sub>
        <Menu.Sub>
          <Menu.Sub.Target>
            <Menu.Sub.Item>Share</Menu.Sub.Item>
          </Menu.Sub.Target>
          <Menu.Sub.Dropdown>
            <Menu.Item>Copy link</Menu.Item>
            <Menu.Item>Invite a reviewer</Menu.Item>
          </Menu.Sub.Dropdown>
        </Menu.Sub>
        <Menu.Item>Archive</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ),
};
export const MenuSubTarget = {
  ...story(
    "Menu.Sub.Target",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Sub>
            <Menu.Sub.Target {...props}>
              <Menu.Sub.Item>Share</Menu.Sub.Item>
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown>
              <Menu.Item>Copy link</Menu.Item>
            </Menu.Sub.Dropdown>
          </Menu.Sub>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "Menu.Sub.Target",
  tags: ["!dev"],
};
export const MenuSubDropdown = {
  ...story(
    "Menu.Sub.Dropdown",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Sub>
            <Menu.Sub.Target>
              <Menu.Sub.Item>Share</Menu.Sub.Item>
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown {...props}>
              <Menu.Item>Copy link</Menu.Item>
            </Menu.Sub.Dropdown>
          </Menu.Sub>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "Menu.Sub.Dropdown",
  tags: ["!dev"],
};
export const MenuSubItem = {
  ...story(
    "Menu.Sub.Item",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Sub>
            <Menu.Sub.Target>
              <Menu.Sub.Item {...props} />
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown>
              <Menu.Item>Copy link</Menu.Item>
            </Menu.Sub.Dropdown>
          </Menu.Sub>
        </Menu.Dropdown>
      </Menu>
    ),
    { children: "Share" },
    ["onClick"],
  ),
  name: "Menu.Sub.Item",
  tags: ["!dev"],
};
export const MenuCheckboxItem = {
  ...story(
    "Menu.CheckboxItem",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.CheckboxGroup defaultValue={["north"]}>
            <Menu.CheckboxItem value="north" {...props} />
            <Menu.CheckboxItem value="south">South</Menu.CheckboxItem>
          </Menu.CheckboxGroup>
        </Menu.Dropdown>
      </Menu>
    ),
    { children: "North" },
    ["onClick"],
  ),
  name: "Menu.CheckboxItem",
  tags: ["!dev"],
};
export const MenuCheckboxGroup = {
  ...story(
    "Menu.CheckboxGroup",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.CheckboxGroup defaultValue={["north"]} {...props}>
            <Menu.CheckboxItem value="north">North</Menu.CheckboxItem>
            <Menu.CheckboxItem value="south">South</Menu.CheckboxItem>
          </Menu.CheckboxGroup>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "Menu.CheckboxGroup",
  tags: ["!dev"],
};
export const MenuRadioItem = {
  ...story(
    "Menu.RadioItem",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.RadioGroup defaultValue="north">
            <Menu.RadioItem value="north" {...props} />
            <Menu.RadioItem value="south">South</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Dropdown>
      </Menu>
    ),
    { children: "North" },
    ["onClick"],
  ),
  name: "Menu.RadioItem",
  tags: ["!dev"],
};
export const MenuRadioGroup = {
  ...story(
    "Menu.RadioGroup",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.Target>
          <Button>More actions</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.RadioGroup defaultValue="north" {...props}>
            <Menu.RadioItem value="north">North</Menu.RadioItem>
            <Menu.RadioItem value="south">South</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Dropdown>
      </Menu>
    ),
    {},
    [],
  ),
  name: "Menu.RadioGroup",
  tags: ["!dev"],
};
// A context menu needs a visible equivalent. Many keyboards and touch screens cannot open one.
const recordActions = (
  <Menu.Dropdown>
    <Menu.Label>Collection</Menu.Label>
    <Menu.Item>Edit notes</Menu.Item>
    <Menu.Divider />
    <Menu.Item>Archive</Menu.Item>
  </Menu.Dropdown>
);
export const MenuContextMenu = {
  ...story(
    "Menu.ContextMenu",
    (props: Record<string, unknown>) => (
      <Menu>
        <Menu.ContextMenu {...props}>
          <Paper withBorder>
            <Group>
              <Text>Harbour station</Text>
              <Menu>
                <Menu.Target>
                  <Button variant="default">More actions</Button>
                </Menu.Target>
                {recordActions}
              </Menu>
            </Group>
          </Paper>
        </Menu.ContextMenu>
        {recordActions}
      </Menu>
    ),
    {},
    [],
  ),
  name: "Menu.ContextMenu",
  tags: ["!dev"],
};

export const Activate = { ...Playground, tags: ["!dev"], play: activateItem };
