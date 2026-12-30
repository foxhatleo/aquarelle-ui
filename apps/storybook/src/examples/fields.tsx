import {
  Button,
  Checkbox,
  Group,
  NumberInput,
  Radio,
  SimpleGrid,
  Stack,
  StatusIndicator,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@aquarelle-ui/react";
import { useRef, useState } from "react";

// A line could otherwise end at the hyphen. Long identifiers need that break on a narrow screen.
const short = (code: string) => (
  <bdi className="aq-identifier" style={{ whiteSpace: "nowrap" }}>
    {code}
  </bdi>
);

export function Fields() {
  const reference = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("N-1");
  const [revision, reset] = useState(0);
  const [saved, setSaved] = useState(false);
  const valid = /^NW-\d+$/.test(code);
  return (
    <form
      onChange={() => setSaved(false)}
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) {
          reference.current?.focus();
          return;
        }
        setSaved(true);
      }}
      onReset={() => {
        reset((n) => n + 1);
        setCode("N-1");
        setSaved(false);
      }}
    >
      <Stack>
        <Stack gap="lg">
          <Stack>
            <Stack gap="xs">
              <Title order={2}>Station reading</Title>
              <Text c="text-muted">Fields marked * are required.</Text>
            </Stack>
            <SimpleGrid key={revision} cols={{ base: 1, sm: 2 }}>
              <TextInput required label="Station name" defaultValue="North Jetty" />
              <NumberInput label="Depth (cm)" defaultValue={16} min={0} max={500} hideControls />
              <TextInput
                ref={reference}
                required
                label="Reference"
                classNames={{ input: "aq-identifier" }}
                value={code}
                error={
                  !valid && (
                    <bdi>
                      Enter {short("NW-")} followed by digits, for example {short("NW-14")}.
                    </bdi>
                  )
                }
                onChange={(event) => setCode(event.currentTarget.value)}
              />
              <TextInput label="Sample (read-only)" classNames={{ input: "aq-identifier" }} value="NW-401" readOnly />
            </SimpleGrid>
            <Textarea label="Conditions" description="Record any change in visibility." autosize minRows={3} />
          </Stack>
          <Stack key={"sharing-" + revision}>
            <Title order={2}>Sharing</Title>
            <Radio.Group label="Who can edit?" name="editors" defaultValue="team">
              <Stack gap="xs">
                <Radio value="you" label="Only you" />
                <Radio value="team" label="Survey team" />
              </Stack>
            </Radio.Group>
            <Stack gap="xs">
              <Checkbox label="Include the original photographs" defaultChecked />
              <Checkbox label="Notify reviewers when the survey closes" defaultChecked />
            </Stack>
          </Stack>
        </Stack>
        <Group gap="sm">
          <Button type="reset" variant="default">
            Reset
          </Button>
          <Button type="submit">Save reading</Button>
          <Text component="output">{saved && <StatusIndicator tone="success">Reading saved.</StatusIndicator>}</Text>
        </Group>
      </Stack>
    </form>
  );
}
