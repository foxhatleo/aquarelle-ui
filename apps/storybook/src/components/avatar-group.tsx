import { Avatar, AvatarGroup } from "@aquarelle-ui/react";

export const defaults = {};
export function Example(props: Partial<Parameters<typeof AvatarGroup>[0]> = {}) {
  return (
    <AvatarGroup {...defaults} {...props}>
      <Avatar src="./photos/person-3.webp" alt="Mara" />
      <Avatar src="./photos/person-2.webp" alt="Theo" />
      <Avatar alt="Ines">IN</Avatar>
      <Avatar src="./photos/person-1.webp" alt="Noor" />
      <Avatar alt="3 more people">+3</Avatar>
    </AvatarGroup>
  );
}
