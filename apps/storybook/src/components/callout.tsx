import { Callout } from "@aquarelle-ui/react/editorial";

export const defaults = {
  tone: "info",
  title: "Before sampling",
  children: "Rinse the probe in clean water.",
} as const;
export function Example(props: Partial<Parameters<typeof Callout>[0]> = {}) {
  return (
    <Callout {...defaults} {...props}>
      <p>
        <bdi>{props.children ?? defaults.children}</bdi>
      </p>
    </Callout>
  );
}
