import {
  ActionIcon,
  Anchor,
  Button,
  CloseButton,
  CopyButton,
  Group,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@aquarelle-ui/react";
import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";

export function Actions() {
  const [saved, setSaved] = useState(false);
  const [included, include] = useState(false);
  const [visible, show] = useState(false);
  const notes = useRef<HTMLButtonElement>(null);

  return (
    <Stack>
      <Group gap="sm">
        <Title order={2}>North Jetty</Title>
        <Text component="bdi" className="aq-identifier" c="text-muted">
          NW-034
        </Text>
        <Tooltip label={saved ? "Remove bookmark" : "Bookmark this entry"}>
          <ActionIcon
            aria-label="Bookmark"
            aria-pressed={saved}
            variant={saved ? "filled" : "light"}
            onClick={() => setSaved(!saved)}
          >
            <BookmarkSimpleIcon weight={saved ? "fill" : "bold"} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Group>
        <CopyButton value="NW-034">
          {({ copied, copy }) => (
            <Button variant="default" onClick={copy}>
              {copied ? "Copied" : "Copy station ID"}
            </Button>
          )}
        </CopyButton>
        <Button onClick={() => include(!included)} variant={included ? "default" : "filled"}>
          {included ? "Remove from survey" : "Add to survey"}
        </Button>
      </Group>
      <Text component="output">{included ? "Added to this survey." : "Available to add to this survey."}</Text>
      <Group gap="md">
        <Button
          className="aq-flush"
          variant="subtle"
          aria-expanded={visible}
          ref={notes}
          onClick={() => show(!visible)}
        >
          {visible ? "Hide field notes" : "Read field notes"}
        </Button>
        <Anchor href="#station-details">Station details</Anchor>
      </Group>
      {visible && (
        <Group justify="space-between" wrap="nowrap">
          <Text>Low water uncovered the lower walkway at 06:00.</Text>
          <CloseButton
            className="aq-flush"
            size="xs"
            aria-label="Dismiss note"
            onClick={() => {
              show(false);
              notes.current?.focus();
            }}
          />
        </Group>
      )}
      <Text id="station-details" tabIndex={-1} c="text-muted">
        Monitoring depth and temperature since 2022.
      </Text>
    </Stack>
  );
}
