import { AspectRatio, Paper } from "@aquarelle-ui/react";

export const defaults = { ratio: 16 / 9, maw: 480 };
export function Example(props: Partial<Parameters<typeof AspectRatio>[0]> = {}) {
  return (
    <AspectRatio {...defaults} {...props}>
      <Paper withBorder>Survey map (16 by 9)</Paper>
    </AspectRatio>
  );
}
