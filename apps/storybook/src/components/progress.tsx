import { Progress } from "@aquarelle-ui/react";

export const defaults = { value: 62, "aria-label": "Import progress", size: "md" };
export function Example(props: Partial<Parameters<typeof Progress>[0]> = {}) {
  return (
    <div>
      <div style={{ marginBlockEnd: "var(--aq-space-sm)" }}>
        <bdi>
          {props["aria-label"] ?? defaults["aria-label"]}
          {!props.indeterminate && ` (${props.value ?? defaults.value}%)`}
        </bdi>
      </div>
      <Progress {...defaults} {...props} />
    </div>
  );
}
