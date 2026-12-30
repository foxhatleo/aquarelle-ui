import { Blockquote } from "@aquarelle-ui/react";

export const defaults = {
  children: "The shore had shifted since the last visit.",
  cite: "Field log, 21 June",
} as const;
export function Example(props: Partial<Parameters<typeof Blockquote>[0]> = {}) {
  return (
    <Blockquote {...defaults} {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </Blockquote>
  );
}
