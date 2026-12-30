import { Stepper } from "@aquarelle-ui/react";

export const defaults = { defaultActive: 1, orientation: "vertical" } as const;
export function Example(props: Omit<Parameters<typeof Stepper>[0], "children" | "active"> = defaults) {
  return (
    <Stepper {...props}>
      <Stepper.Step label="Collect">Enter station details</Stepper.Step>
      <Stepper.Step label="Review">Check names</Stepper.Step>
      <Stepper.Completed>Survey ready</Stepper.Completed>
    </Stepper>
  );
}
