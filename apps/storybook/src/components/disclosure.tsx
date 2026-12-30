import { Disclosure } from "@aquarelle-ui/react/motion";

export const defaults = {
  label: "Sampling notes",
  children: "Use the calibrated sensor.",
  defaultExpanded: false,
};
export function Example(props: Parameters<typeof Disclosure>[0] = defaults) {
  return (
    <Disclosure {...props}>
      <bdi>{props.children ?? defaults.children}</bdi>
    </Disclosure>
  );
}
