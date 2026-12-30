import { TextInput } from "@aquarelle-ui/react";
import { FormSection } from "@aquarelle-ui/react/forms";

export const defaults = { title: "Station", order: 2, description: "Use the name on the marker." } as const;
export function Example(props: Partial<Parameters<typeof FormSection>[0]> = {}) {
  return (
    <FormSection {...defaults} {...props} description={<bdi>{props.description ?? defaults.description}</bdi>}>
      <TextInput label="Name" />
    </FormSection>
  );
}
