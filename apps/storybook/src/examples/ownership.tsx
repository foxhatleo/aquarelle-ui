import {
  Button,
  Checkbox,
  Group,
  HoverCard,
  Modal,
  Stack,
  StatusIndicator,
  Stepper,
  Text,
  Tooltip,
} from "@aquarelle-ui/react";
import { useRef, useState, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";

/** What a step says first. Focus moves here, because the button that led to the step is gone. */
function Lead({ ref, children }: { ref: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <Text component="div" w="fit-content" ref={ref} tabIndex={-1}>
      {children}
    </Text>
  );
}

function SamplingTime() {
  const [tip, setTip] = useState(false);
  return (
    <Text>
      Sampled at 06:00{" "}
      <Tooltip label="Coordinated Universal Time" opened={tip} onOpenedChange={setTip}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The keyboard needs a way to the tooltip. */}
        <abbr tabIndex={0} style={{ textDecoration: "underline dotted" }}>
          UTC
        </abbr>
      </Tooltip>{" "}
      on 16 March.
    </Text>
  );
}

function RecordDetails() {
  const [details, show] = useState(false);
  return (
    <>
      <Modal
        title="Sampling time"
        renderTrigger={(props) => (
          <Button {...props} variant="default">
            Show record
          </Button>
        )}
      >
        North Jetty read 16 cm at 06:00 UTC.
      </Modal>
      <HoverCard opened={details} onOpenedChange={show}>
        <HoverCard.Target>
          <Button variant="default">Site details</Button>
        </HoverCard.Target>
        <HoverCard.Dropdown>Three metres above sea level.</HoverCard.Dropdown>
      </HoverCard>
    </>
  );
}

export function Example() {
  const lead = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [allowed, allow] = useState(false);
  const [denied, explain] = useState(false);
  const submitted = step === 2;
  function request(next: number) {
    explain(next > 0 && !allowed);
    if (!next || allowed) setStep(next);
  }
  /** For the buttons below, which leave with their step. */
  function go(next: number) {
    flushSync(() => request(next));
    if (!next || allowed) lead.current?.focus();
  }
  return (
    <Stack>
      <Stepper active={step} onActiveChange={request}>
        <Stepper.Step label="Check" allowStepSelect={!submitted}>
          <Lead ref={lead}>Verify the sampling time.</Lead>
          <SamplingTime />
        </Stepper.Step>
        <Stepper.Step label="Submit" allowStepSelect={!submitted}>
          <Lead ref={lead}>The record is ready.</Lead>
        </Stepper.Step>
        <Stepper.Completed>
          <Lead ref={lead}>
            <StatusIndicator tone="success">Record submitted</StatusIndicator>
          </Lead>
        </Stepper.Completed>
      </Stepper>
      {!submitted && (
        <Checkbox
          label="Time verified"
          checked={allowed}
          error={denied && <span role="alert">Verify the time before continuing.</span>}
          onChange={(e) => {
            const checked = e.currentTarget.checked;
            allow(checked);
            explain(false);
            if (!checked) setStep(0);
          }}
        />
      )}
      <Group key={step}>
        {step === 0 && (
          <>
            <RecordDetails />
            <Button onClick={() => go(1)}>Continue</Button>
          </>
        )}
        {step === 1 && (
          <>
            <Button variant="default" onClick={() => go(0)}>
              Back
            </Button>
            <Button onClick={() => go(2)}>Submit record</Button>
          </>
        )}
        {submitted && (
          <Button
            variant="default"
            onClick={() => {
              allow(false);
              go(0);
            }}
          >
            Review another record
          </Button>
        )}
      </Group>
    </Stack>
  );
}
