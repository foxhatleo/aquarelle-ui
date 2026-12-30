import { Button, Menu } from "@aquarelle-ui/react";

export const defaults = {};
export function Example(props: Partial<Parameters<typeof Menu>[0]> = {}) {
  return (
    <Menu {...defaults} {...props}>
      <Menu.Target>
        <Button>More actions</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>Collection</Menu.Label>
        <Menu.Item>Edit notes</Menu.Item>
        <Menu.Divider />
        <Menu.Item>Archive</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
