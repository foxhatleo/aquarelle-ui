import { Container } from "@aquarelle-ui/react";

export const defaults = {
  size: "sm",
  children: "A sheltered cove with a narrow entrance.",
  bg: "surface",
  p: "md",
} as const;
export function Example(props: Partial<Parameters<typeof Container>[0]> = {}) {
  return (
    <Container {...defaults} {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </Container>
  );
}
