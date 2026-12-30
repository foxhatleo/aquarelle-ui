import { NavLink } from "@aquarelle-ui/react";

export const defaults = {
  label: "Reef log",
  description: "12 records",
  href: "#reef",
  active: true,
  "aria-current": "page",
} as const;
export function Example(props: Partial<Parameters<typeof NavLink<"a">>[0]> = {}) {
  return <NavLink {...defaults} {...props} />;
}
