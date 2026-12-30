import { Anchor, Breadcrumbs } from "@aquarelle-ui/react";

export const defaults = { separator: "/" };
export function Example(props: Partial<Parameters<typeof Breadcrumbs>[0]> = {}) {
  return (
    <nav aria-label="Breadcrumb">
      <Breadcrumbs {...defaults} {...props}>
        <Anchor href="#stations">Stations</Anchor>
        <span aria-current="page" id="stations">
          East Pier
        </span>
      </Breadcrumbs>
    </nav>
  );
}
