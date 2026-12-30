import { Textarea } from "@aquarelle-ui/react";

export const defaults = {
  label: "Observations",
  description: "Add a note about the weather.",
  minRows: 3,
  autosize: true,
};
export function Example(props: Partial<Parameters<typeof Textarea>[0]> = {}) {
  const { description = defaults.description, ...field } = props;
  return <Textarea {...defaults} {...field} description={description && <bdi>{description}</bdi>} />;
}
