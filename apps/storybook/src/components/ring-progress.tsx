import { RingProgress, Text } from "@aquarelle-ui/react";

export const defaults = {
  size: 120,
  "aria-label": "Import progress",
  sections: [{ value: 62 }],
};
export function Example(props: Partial<Parameters<typeof RingProgress>[0]> = {}) {
  const total = (props.sections ?? defaults.sections).reduce((sum, { value }) => sum + value, 0);
  return (
    <RingProgress
      {...defaults}
      label={<Text ta="center">{props.indeterminate ? "Importing" : `${total}% imported`}</Text>}
      {...props}
    />
  );
}
