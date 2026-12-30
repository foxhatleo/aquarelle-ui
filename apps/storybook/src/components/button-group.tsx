import { Button, ButtonGroup } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = { orientation: "horizontal" } as const;
export function Example(props: Partial<Parameters<typeof ButtonGroup>[0]> = {}) {
  const [step, setStep] = useState(2);
  return (
    <div>
      <ButtonGroup {...defaults} {...props}>
        <Button
          variant="default"
          aria-disabled={step <= 1}
          data-disabled={step <= 1}
          onClick={() => {
            if (step > 1) setStep(step - 1);
          }}
        >
          Back
        </Button>
        <Button
          aria-disabled={step >= 4}
          data-disabled={step >= 4}
          onClick={() => {
            if (step < 4) setStep(step + 1);
          }}
        >
          Continue
        </Button>
      </ButtonGroup>
      <output className="aq-tabular" style={{ display: "block", marginBlockStart: "var(--aq-space-sm)" }}>
        <bdi>Step {step} of 4</bdi>
      </output>
    </div>
  );
}
