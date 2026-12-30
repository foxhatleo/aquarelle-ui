import { TextInput } from "@aquarelle-ui/react";

export const defaults = {
  label: "Station",
  description: "Use the name on the field marker.",
  placeholder: "e.g. North Jetty",
  required: true,
};
export function Example(props: Partial<Parameters<typeof TextInput>[0]> = {}) {
  const { description = defaults.description, error, ...field } = props;
  return (
    <TextInput
      {...defaults}
      {...field}
      error={typeof error === "string" && error ? <bdi>{error}</bdi> : error}
      description={description && <bdi>{description}</bdi>}
    />
  );
}
