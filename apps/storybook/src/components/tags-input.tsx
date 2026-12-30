import { TagsInput } from "@aquarelle-ui/react";

export const defaults = { label: "Species", description: "Press Enter after each name.", defaultValue: ["Kelp"] };
export function Example(props: Partial<Parameters<typeof TagsInput>[0]> = {}) {
  const { description = defaults.description, ...field } = props;
  return <TagsInput {...defaults} {...field} description={description && <bdi>{description}</bdi>} />;
}
