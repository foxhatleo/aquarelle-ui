import { FileInput } from "@aquarelle-ui/react";
import { FileTextIcon } from "@phosphor-icons/react";

export const defaults = {
  label: "Field notes",
  accept: ".txt,.csv",
  description: "Text or CSV files",
  placeholder: "Choose notes",
  clearable: true,
  clearButtonProps: { "aria-label": "Clear files" },
};
export function Example(props: Partial<Parameters<typeof FileInput<boolean>>[0]> = {}) {
  return <FileInput {...defaults} leftSection={<FileTextIcon weight="bold" size={16} aria-hidden />} {...props} />;
}
