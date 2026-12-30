import { Spoiler } from "@aquarelle-ui/react";

export const defaults = {
  children:
    "The morning tide covered the lower steps at North Jetty. At East Pier, the crew moved the gauge to a sheltered post and waited for the wake to settle. The second reading matched the harbour station within two centimetres. The next survey will repeat both measurements at low tide.",
  maxHeight: 48,
  showLabel: "Read full report",
  hideLabel: "Collapse report",
};
export function Example(props: Partial<Parameters<typeof Spoiler>[0]> = {}) {
  return (
    <div style={{ maxInlineSize: "var(--aq-reading-measure)" }}>
      <Spoiler {...defaults} {...props}>
        <p style={{ margin: 0 }}>
          <bdi>{props.children ?? defaults.children}</bdi>
        </p>
      </Spoiler>
    </div>
  );
}
