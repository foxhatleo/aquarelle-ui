import { Button } from "@aquarelle-ui/react";

export const defaults = {
  children: "Save changes",
  variant: "filled",
  size: "md",
  loading: false,
  disabled: false,
  fullWidth: false,
} as const;
export function Example(props: Partial<Parameters<typeof Button<"button">>[0]> = {}) {
  return <Button {...defaults} {...props} />;
}
