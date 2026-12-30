import { PasswordInput } from "@aquarelle-ui/react";

export const defaults = { label: "Password", autoComplete: "off" };
export function Example(props: Partial<Parameters<typeof PasswordInput>[0]> = {}) {
  return <PasswordInput {...defaults} {...props} />;
}
