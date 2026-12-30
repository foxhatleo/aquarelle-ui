import { Alert, Button, EmptyState, Group, Progress, Stack, StatusIndicator, Text } from "@aquarelle-ui/react";
import { useEffect, useRef, useState } from "react";

type Stage = "empty" | "checking" | "review" | "saved";

const steps = {
  checking: { action: "Review results", next: "review" },
  review: { action: "Save 12 valid rows", next: "saved" },
  saved: { action: "Start over", next: "empty" },
} as const;
const total = 14;

export function Feedback() {
  const [stage, setStage] = useState<Stage>("empty");
  const [checked, setChecked] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const shown = useRef(stage);
  const waiting = stage === "checking" && checked < total;

  // The empty state takes its button with it, so focus the one that replaces it.
  useEffect(() => {
    if (shown.current !== stage) button.current?.focus();
    shown.current = stage;
  }, [stage]);
  // Your app reports the rows as it checks them. This sample takes a moment for each group.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setChecked((rows) => (rows < 9 ? 9 : total)), 900);
    return () => clearInterval(timer);
  }, [waiting]);

  function start() {
    setChecked(5);
    setStage("checking");
  }
  if (stage === "empty")
    return (
      <EmptyState
        title="No observations yet"
        order={2}
        action={
          <Button ref={button} onClick={start}>
            Import observations
          </Button>
        }
      >
        Import a survey file to check its rows before saving.
      </EmptyState>
    );
  const { action, next } = steps[stage];
  return (
    <Stack gap="sm">
      <output hidden={stage === "review"}>
        {stage === "checking" && `Checked ${checked} of ${total} rows in survey.csv.`}
        {stage === "saved" && <StatusIndicator tone="success">12 observations saved</StatusIndicator>}
      </output>
      {stage === "checking" && <Progress value={(checked / total) * 100} aria-label="Rows checked" />}
      {stage === "review" && (
        <Alert color="warning" title="Two rows need attention">
          Rows 3 and 5 have no date. You can save the other 12 now.
        </Alert>
      )}
      {stage === "saved" && <Text>Add dates to the two remaining rows before importing them again.</Text>}
      <Group>
        {/* A disabled button would lose focus, so this one stays in reach and ignores a press until the rows are ready. */}
        <Button
          ref={button}
          aria-disabled={waiting}
          data-disabled={waiting}
          onClick={() => {
            if (!waiting) setStage(next);
          }}
        >
          {action}
        </Button>
      </Group>
    </Stack>
  );
}
