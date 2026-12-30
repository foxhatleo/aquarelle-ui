import { Reveal } from "@aquarelle-ui/react/motion";

export const defaults = { visible: true, children: "All stations are up to date.", effect: "fade" } as const;
export function Example(props: Partial<Parameters<typeof Reveal>[0]> = {}) {
  return (
    <Reveal {...defaults} {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </Reveal>
  );
}
