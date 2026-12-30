import { Paper } from "@aquarelle-ui/react";

export const defaults = { withBorder: true, children: "Last reviewed on 18 June." } as const;
export function Example(props: Partial<Parameters<typeof Paper<"div">>[0]> = {}) {
  return (
    <Paper {...defaults} {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </Paper>
  );
}
