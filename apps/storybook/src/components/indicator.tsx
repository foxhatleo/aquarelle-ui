import { Avatar, Indicator } from "@aquarelle-ui/react";

export const defaults = { label: "3", size: 22, offset: 3, withBorder: true };
export function Example(props: Partial<Parameters<typeof Indicator>[0]> = {}) {
  const count = props.label ?? defaults.label;
  return (
    <Indicator {...defaults} {...props}>
      <Avatar
        aria-label={
          !props.disabled && (typeof count === "number" || typeof count === "string")
            ? "North wing, " + count + " updates"
            : "North wing"
        }
      >
        NW
      </Avatar>
    </Indicator>
  );
}
