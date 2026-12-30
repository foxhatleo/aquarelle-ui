import {
  ActionIcon,
  Anchor,
  Button,
  Checkbox,
  CopyButton,
  Drawer,
  Group,
  HoverCard,
  Menu,
  Modal,
  Popover,
  Stack,
  Text,
  Tooltip,
  VisuallyHidden,
  useDisclosure,
} from "@aquarelle-ui/react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useState } from "react";

export function Overlays() {
  const [coastal, setCoastal] = useState(false);
  const [details, detailsPanel] = useDisclosure();
  const [dialog, showDialog] = useState(false);
  const [filters, showFilters] = useState(false);
  return (
    <Stack>
      <Group>
        <Drawer
          title="Filters"
          opened={filters}
          onOpenedChange={showFilters}
          renderTrigger={(trigger) => (
            <Button variant="default" {...trigger}>
              Show filters{coastal ? " (1)" : ""}
            </Button>
          )}
        >
          <Stack>
            <Checkbox
              label="Coastal stations only"
              checked={coastal}
              onChange={(event) => setCoastal(event.currentTarget.checked)}
            />
            <output>{coastal ? "Showing 3 coastal stations." : "Showing all stations."}</output>
            <Group justify="end">
              <Button onClick={() => showFilters(false)}>Done</Button>
            </Group>
          </Stack>
        </Drawer>
        <Menu>
          <Menu.Target>
            <Button variant="light">More actions</Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>Collection</Menu.Label>
            <Menu.Item onClick={() => showFilters(true)}>Filters</Menu.Item>
            <Menu.Divider />
            <Menu.Item onClick={() => showDialog(true)}>Review</Menu.Item>
          </Menu.Dropdown>
        </Menu>
        <Modal
          title="Review import"
          opened={dialog}
          onOpenedChange={showDialog}
          renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>}
        >
          <Text>18 entries are ready for review.</Text>
          <div className="aq-dialog-footer">
            <Button onClick={() => showDialog(false)}>Done</Button>
          </div>
        </Modal>
      </Group>
      <Group gap="md">
        <Popover
          width={220}
          opened={details}
          onChange={(value) => (value ? detailsPanel.open() : detailsPanel.close())}
          trapFocus
          returnFocus
        >
          <Popover.Target>
            <Button className="aq-flush" variant="subtle" onClick={detailsPanel.toggle}>
              Station details
            </Button>
          </Popover.Target>
          <Popover.Dropdown>
            Station 4 at North Jetty
            <Button mt="xs" size="xs" onClick={detailsPanel.close}>
              Close details
            </Button>
          </Popover.Dropdown>
        </Popover>
        <HoverCard>
          <HoverCard.Target>
            <Anchor href="#station">North Jetty</Anchor>
          </HoverCard.Target>
          <HoverCard.Dropdown>Sampled twice a day.</HoverCard.Dropdown>
        </HoverCard>
      </Group>
      <Group gap="xs">
        <Text>
          Station ID <bdi className="aq-identifier">NW-034</bdi>
        </Text>
        <CopyButton value="NW-034">
          {({ copied, copy }) => (
            <>
              {/* A tap shows it too, because only the tooltip tells that the value was copied. */}
              <Tooltip
                offset={12}
                label={copied ? "Copied" : "Copy station ID"}
                events={{ hover: true, focus: true, touch: true }}
              >
                <ActionIcon className="aq-flush" variant="subtle" size="xs" aria-label="Copy station ID" onClick={copy}>
                  {copied ? <CheckIcon weight="bold" /> : <CopyIcon weight="bold" />}
                </ActionIcon>
              </Tooltip>
              <VisuallyHidden aria-live="polite">{copied ? "Station ID copied" : ""}</VisuallyHidden>
            </>
          )}
        </CopyButton>
      </Group>
      <Text id="station">North Jetty is sampled twice a day. It stands 3 m above mean sea level.</Text>
    </Stack>
  );
}
