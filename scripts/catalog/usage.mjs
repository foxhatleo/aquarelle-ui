// Independent JSX examples. The catalog build checks each module with just its public imports.
const snippets = {
  FocusTrap: "<FocusTrap active={false}><div><Button>Review</Button></div></FocusTrap>",
  SkipLink: '<SkipLink href="#report">Skip to report</SkipLink>',
  VisuallyHidden: "<VisuallyHidden>Add a record</VisuallyHidden>",
  ActionIcon: '<ActionIcon aria-label="Add station">\n  <PlusIcon weight="bold" />\n</ActionIcon>',
  ActionIconGroup:
    '<ActionIconGroup>\n  <ActionIcon aria-label="Decrease zoom"><MinusIcon weight="bold" /></ActionIcon>\n  <ActionIcon aria-label="Increase zoom"><PlusIcon weight="bold" /></ActionIcon>\n</ActionIconGroup>',
  Button: "<Button>Save changes</Button>",
  ButtonGroup: '<ButtonGroup>\n  <Button variant="default">Back</Button>\n  <Button>Continue</Button>\n</ButtonGroup>',
  CloseButton: '<CloseButton aria-label="Close inspector" />',
  CopyButton: `<Group gap="xs">
  <Text component="bdi" className="aq-identifier">NW-034</Text>
  <CopyButton value="NW-034">
    {({ copy, copied }) => (
      <>
        <ActionIcon className="aq-flush" variant="subtle" size="xs" aria-label="Copy station ID" onClick={copy}>
          {copied ? <CheckIcon weight="bold" /> : <CopyIcon weight="bold" />}
        </ActionIcon>
        <VisuallyHidden aria-live="polite">{copied ? "Station ID copied" : ""}</VisuallyHidden>
      </>
    )}
  </CopyButton>
</Group>`,
  UnstyledButton: `<UnstyledButton p="md" bd="1px solid border-control" bdrs="md">
  North Jetty
</UnstyledButton>`,
  Code: "<Code>survey.depth</Code>",
  CodeBlock: '<CodeBlock language="TypeScript" source="const depth = 16;" />',
  CodeTabs:
    '<CodeTabs\n  label="Survey files"\n  files={[\n    { filename: "depth.ts", language: "TypeScript", source: "export const depth = 16;" },\n    { filename: "survey.csv", source: "station,depth\\nEast Pier,9" },\n  ]}\n/>',
  DiffViewer: '<DiffViewer filename="depth.ts" source={"-const depth = 61;\\n+const depth = 16;"} />',
  Kbd: "<Kbd>Enter</Kbd>",
  LogViewer: '<LogViewer filename="survey.log" lines={["Reading 14 rows", "14 rows accepted"]} />',
  Chat: '<Chat\n  suggestions={["Compare stations", "Compare depths"]}\n  stream={async function* () { yield "The deepest station is South Pier."; }}\n/>',
  ChatMessage:
    '<ChatMessage\n  message={{ id: "1", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] }}\n/>',
  Composer: '<Composer status="idle" onSend={() => true} onStop={() => {}} onRetry={() => {}} />',
  Transcript:
    '<Transcript\n  messages={[\n    { id: "1", author: "user", parts: [{ type: "text", text: "Which station is deepest?" }] },\n    { id: "2", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] },\n  ]}\n/>',
  Accordion:
    '<Accordion>\n  <Accordion.Item value="depth">\n    <Accordion.Control>Depth</Accordion.Control>\n    <Accordion.Panel>16 cm</Accordion.Panel>\n  </Accordion.Item>\n</Accordion>',
  Avatar: '<Avatar alt="North wing">NW</Avatar>',
  AvatarGroup:
    '<AvatarGroup>\n  <Avatar src="/mara.jpg" alt="Mara" />\n  <Avatar alt="Ines">IN</Avatar>\n  <Avatar alt="3 more people">+3</Avatar>\n</AvatarGroup>',
  Badge: "<Badge>Reef</Badge>",
  Card: "<Card withBorder>North Jetty</Card>",
  CollectionToolbar: '<CollectionToolbar label="Find stations" />',
  DataTable:
    '<DataTable\n  caption="Channel survey"\n  rows={[{ id: "north", name: "North Jetty" }]}\n  getId={row => row.id}\n  columns={[{ id: "name", label: "Station", value: row => row.name }]}\n/>',
  Image: '<Image src="/oystercatchers.jpg" alt="Two oystercatchers on a beach" w={320} />',
  Indicator: '<Indicator label="3" size={22}>\n  <Avatar aria-label="North wing, 3 updates">NW</Avatar>\n</Indicator>',
  Spoiler:
    '<Spoiler maxHeight={48} showLabel="Read full report" hideLabel="Collapse report">\n  The morning tide covered the lower steps at North Jetty. At East Pier, the crew moved the gauge to a sheltered post and waited for the wake to settle.\n</Spoiler>',
  Table:
    '<Table>\n  <Table.Caption>Station depths</Table.Caption>\n  <Table.Thead>\n    <Table.Tr><Table.Th scope="col">Site</Table.Th><Table.Th scope="col" ta="end">Depth</Table.Th></Table.Tr>\n  </Table.Thead>\n  <Table.Tbody>\n    <Table.Tr><Table.Td>Jetty</Table.Td><Table.Td ta="end">16 cm</Table.Td></Table.Tr>\n  </Table.Tbody>\n</Table>',
  Timeline: `<Timeline active={1}>
  <Timeline.Item title="Collected">19 June</Timeline.Item>
  <Timeline.Item title="Reviewed">21 June</Timeline.Item>
  <Timeline.Item title="Published">Planned for 24 June</Timeline.Item>
</Timeline>`,
  Alert: '<Alert color="warning" title="Check the station code">Enter a reference beginning with NW.</Alert>',
  ConfirmDialog:
    '<ConfirmDialog title="Delete observation?" confirmLabel="Delete" tone="danger" onConfirm={() => {}}\n  renderTrigger={props => <Button {...props} variant="light" color="danger">Delete observation</Button>}>\n  This cannot be undone.\n</ConfirmDialog>',
  EmptyState: `<EmptyState title="No observations yet" order={2} action={<Button>Add reading</Button>}>
  Add your first reading to begin the log.
</EmptyState>`,
  Loader: '<Loader aria-label="Reading observations" />',
  LoadingOverlay: '<Box pos="relative" aria-busy><LoadingOverlay visible /><Button disabled>Save</Button></Box>',
  NotificationQueue: {
    types: ["NotificationHandle"],
    setup: `const notices = useRef<NotificationHandle>(null);
const save = () => notices.current?.push({ id: "note", message: "Note saved", tone: "success", timeout: 6000 });`,
    jsx: `<>
  <Button onClick={save}>Save note</Button>
  <NotificationQueue label="Survey updates" handleRef={notices} />
</>`,
  },
  Progress: '<Progress aria-label="Import progress" value={62} />',
  RingProgress: `<RingProgress
  aria-label="Import progress"
  sections={[{ value: 62 }]}
  label="62% imported"
/>`,
  Skeleton: `<Group align="start" wrap="nowrap" aria-busy>
  <Skeleton circle height={40} flex="none" />
  <Stack gap={0} flex={1}>
    <Skeleton h="0.6lh" my="0.2lh" w="40%" />
    <Skeleton h="0.6lh" my="0.2lh" />
  </Stack>
</Group>`,
  StatusIndicator: '<StatusIndicator tone="success">Synced</StatusIndicator>',
  ErrorSummary: '<ErrorSummary errors={[{ id: "station-name", message: "Enter the station name." }]} />',
  FormSection: '<FormSection title="Station" order={2}><TextInput label="Name" /></FormSection>',
  SaveBar: '<SaveBar status="Unsaved changes" />',
  UploadQueue: '<UploadQueue label="Field notes" {...useUploads(async (_, { report }) => report(100))} />',
  AsyncChoice: '<AsyncChoice label="Destination" load={async () => [{ label: "North Jetty", value: "north" }]} />',
  Autocomplete: '<Autocomplete label="Last sighting" data={["North Jetty", "East Pier"]} />',
  Checkbox: '<Checkbox label="Include the original photographs" />',
  CheckboxGroup:
    '<CheckboxGroup label="Survey team">\n  <Checkbox value="east" label="East Pier" />\n  <Checkbox value="north" label="North Jetty" />\n</CheckboxGroup>',
  Chip: "<Chip>Sand</Chip>",
  ChipGroup: `<InputWrapper id="habitat" labelElement="div" label="Habitat">
  <ChipGroup multiple>
    <Group gap="xs" role="group" aria-labelledby="habitat-label">
      <Chip value="sand">Sand</Chip>
      <Chip value="rock">Rock</Chip>
    </Group>
  </ChipGroup>
</InputWrapper>`,
  ColorInput: '<ColorInput label="Map marker" placeholder="Choose a color" />',
  Combobox: {
    setup: "const combobox = useCombobox();",
    jsx: `<Combobox store={combobox} onOptionSubmit={() => combobox.closeDropdown()}>
  <Combobox.Target targetType="button">
    <Button aria-label="Choose a station" onClick={() => combobox.toggleDropdown()}>Choose a station</Button>
  </Combobox.Target>
  <Combobox.Dropdown>
    <Combobox.Options aria-label="Stations">
      <Combobox.Option value="north">North Jetty</Combobox.Option>
    </Combobox.Options>
  </Combobox.Dropdown>
</Combobox>`,
  },
  DateField: '<DateField label="Observation date" />',
  DateRange: '<DateRange label="Survey window" />',
  Fieldset: '<Fieldset legend="Site"><TextInput label="Station" /></Fieldset>',
  FileButton: {
    setup: 'const [name, setName] = useState("");',
    jsx: `<Group gap="sm">
  <FileButton
    accept=".csv"
    onPick={(file) => setName(file.name)}
    renderTrigger={(props) => <Button {...props}>Import notes</Button>}
  />
  <output>{name}</output>
</Group>`,
  },
  FileInput: '<FileInput label="Field notes" accept=".csv" />',
  Input:
    '<InputWrapper label="Station">\n  <Input component="button" type="button" pointer>North Jetty</Input>\n</InputWrapper>',
  MultiSelect: '<MultiSelect label="Stops" data={["North Jetty", "East Pier"]} clearable />',
  NativeSelect: '<NativeSelect label="Station" data={["North Jetty", "East Pier"]} />',
  NumberInput: '<NumberInput label="Depth (cm)" min={0} />',
  PasswordInput: '<PasswordInput label="Password" autoComplete="current-password" />',
  PinInput: `<>
  <InputLabel id="survey-code" labelElement="div">Survey code (4 digits)</InputLabel>
  <PinInput aria-labelledby="survey-code" length={4} getInputProps={(i) => ({ "aria-label": \`Digit \${i + 1} of 4\` })} />
</>`,
  Radio: '<Radio name="team" label="Coastal team" value="coastal" />',
  RadioGroup:
    '<RadioGroup label="Survey team">\n  <Radio value="east" label="East Pier" />\n  <Radio value="north" label="North Jetty" />\n</RadioGroup>',
  RangeSlider: '<RangeSlider thumbFromLabel="Minimum depth" thumbToLabel="Maximum depth" />',
  Rating: `<InputWrapper id="visibility" labelElement="div" label="Visibility">
  <Rating role="group" aria-labelledby="visibility-label" defaultValue={3} getSymbolLabel={(value) => value + " out of 5"} />
</InputWrapper>`,
  SegmentedControl: '<SegmentedControl aria-label="Display mode" data={["Map", "List"]} />',
  Select:
    '<Select label="Starting point" placeholder="Choose a station" data={["North Jetty", "East Pier", "South Bank"]} />',
  Slider: '<Slider thumbLabel="Tide height" defaultValue={40} />',
  Switch: '<Switch label="Notify reviewers" />',
  SwitchGroup:
    '<SwitchGroup label="Notify me about">\n  <Switch value="readings" label="New readings" />\n  <Switch value="reviews" label="Review requests" />\n</SwitchGroup>',
  TagsInput: '<TagsInput label="Species" description="Press Enter after each name." />',
  Textarea: '<Textarea label="Observations" autosize minRows={3} />',
  TextInput: '<TextInput label="Station" description="Use the name on the field marker." required />',
  AppShell:
    '<AppShell\n  sidebar={<NavLink href="#north-jetty" label="North Jetty" />}\n  labels={{ navigation: "Collections" }}\n>\n  <section id="north-jetty">12 observations in June</section>\n</AppShell>',
  AspectRatio: "<AspectRatio ratio={16 / 9}><div>Survey map</div></AspectRatio>",
  BackgroundImage: '<BackgroundImage src="/coast.jpg" h={160} />',
  Box: '<Box p="lg">Low tide at North Jetty</Box>',
  Center: "<Center h={140}>Map unavailable</Center>",
  Container: '<Container size="sm">A sheltered cove with a narrow entrance.</Container>',
  Divider: '<Divider label="Earlier visits" />',
  Flex: '<Flex gap="sm" wrap="wrap"><span>North Jetty</span><span>East Pier</span></Flex>',
  Grid: "<Grid><Grid.Col span={8}>Observations</Grid.Col><Grid.Col span={4}>Filters</Grid.Col></Grid>",
  Group:
    '<Group justify="flex-end">\n  <Button variant="default">Save draft</Button>\n  <Button>Publish</Button>\n</Group>',
  PageHeader: '<PageHeader title="Observation log" description="North Jetty in June" />',
  Paper: "<Paper withBorder>Last reviewed on 18 June.</Paper>",
  ScrollArea:
    '<ScrollArea h={130} viewportProps={{ tabIndex: 0, role: "region", "aria-label": "Observations" }}>\n  Station history\n</ScrollArea>',
  ScrollRegion: '<ScrollRegion label="Observation fields"><pre>station,latitude,longitude,depth</pre></ScrollRegion>',
  SimpleGrid:
    "<SimpleGrid cols={{ base: 1, sm: 3 }}><div>North Jetty</div><div>East Pier</div><div>South Bank</div></SimpleGrid>",
  SplitView: '<SplitView label="Station list width" primary="Stations">12 records at North Jetty</SplitView>',
  Stack: "<Stack><Text>North Jetty</Text><Text>East Pier</Text></Stack>",
  Disclosure: '<Disclosure label="Sampling notes">Use the calibrated sensor.</Disclosure>',
  Reveal: "<Reveal visible>All stations are up to date.</Reveal>",
  Anchor: '<Anchor href="#survey">Read the survey</Anchor>',
  Breadcrumbs:
    '<Breadcrumbs><Anchor href="/stations">Stations</Anchor><span aria-current="page">East Pier</span></Breadcrumbs>',
  Burger: '<Burger aria-label="Survey navigation" />',
  CommandPalette:
    '<CommandPalette title="Station commands" commands={[{ id: "print", label: "Print report", run: () => window.print() }]} />',
  NavLink: '<NavLink href="#reef" label="Reef log" description="12 records" />',
  Pagination: "<Pagination total={5} />",
  Stepper:
    '<Stepper>\n  <Stepper.Step label="Collect">Enter station details</Stepper.Step>\n  <Stepper.Step label="Review">Check names</Stepper.Step>\n</Stepper>',
  TableOfContents: '<TableOfContents label="Report sections" items={[{ id: "findings", label: "Findings" }]} />',
  Tabs: '<Tabs defaultValue="notes">\n  <Tabs.List aria-label="Collection"><Tabs.Tab value="notes">Notes</Tabs.Tab></Tabs.List>\n  <Tabs.Panel value="notes">12 observations, 2 awaiting review.</Tabs.Panel>\n</Tabs>',
  Drawer:
    '<Drawer title="Filters" renderTrigger={props => <Button {...props}>Show filters</Button>}>\n  <Checkbox label="Coastal stations only" />\n</Drawer>',
  HoverCard:
    '<HoverCard>\n  <HoverCard.Target><Anchor href="#station">North Jetty</Anchor></HoverCard.Target>\n  <HoverCard.Dropdown>Sampled twice a day.</HoverCard.Dropdown>\n</HoverCard>',
  Menu: "<Menu>\n  <Menu.Target><Button>More actions</Button></Menu.Target>\n  <Menu.Dropdown><Menu.Item>Edit notes</Menu.Item></Menu.Dropdown>\n</Menu>",
  Modal:
    '<Modal title="Review import" renderTrigger={props => <Button {...props}>Review import</Button>}>\n  18 records are ready for review.\n</Modal>',
  Popover:
    "<Popover>\n  <Popover.Target><Button>Station details</Button></Popover.Target>\n  <Popover.Dropdown>Sampled twice a day.</Popover.Dropdown>\n</Popover>",
  Portal: `<Portal>
  <Paper
    component="aside"
    aria-label="Tide notice"
    withBorder
    shadow="lg"
    p="sm"
    pos="fixed"
    style={{
      insetBlockEnd: "var(--aq-space-md)",
      insetInlineEnd: "var(--aq-space-md)",
      background: "var(--aq-surface-raised)",
    }}
  >
    Tide table updated
  </Paper>
</Portal>`,
  Tooltip:
    '<Tooltip label="Add station">\n  <ActionIcon aria-label="Add station"><PlusIcon weight="bold" /></ActionIcon>\n</Tooltip>',
  Blockquote: '<Blockquote cite="Field log, 21 June">The shore had shifted since the last visit.</Blockquote>',
  Callout: '<Callout title="Before sampling">Rinse the probe in clean water.</Callout>',
  Figure:
    '<Figure caption="The Aquarelle wordmark." credit="Survey team">\n  <img src="/aquarelle.svg" alt="Aquarelle" />\n</Figure>',
  List: '<List type="ordered"><List.Item>Rinse the probe</List.Item><List.Item>Record the depth</List.Item></List>',
  ReadingProgress: '<ReadingProgress articleId="report" label="Report progress" />',
  Text: "<Text>Water clarity improved after the storm.</Text>",
  Title: "<Title order={2}>Field observations</Title>",
};
const hooks = ["useRef", "useState"];
const icons = ["CheckIcon", "CopyIcon", "MinusIcon", "PlusIcon"];
export function usageFor(name, modules) {
  const snippet = snippets[name];
  const { setup = "", jsx, types = [] } = typeof snippet === "string" ? { jsx: snippet } : (snippet ?? {});
  if (!jsx) throw Error("Missing usage example for " + name);
  const imports = new Map();
  const symbols = new Set(
    Array.from((setup + jsx).matchAll(/<([A-Z]\w*)|\b(use[A-Z]\w*)(?=[(<])/g), (match) => match[1] ?? match[2]),
  );
  for (const symbol of symbols) {
    const path = hooks.includes(symbol)
      ? "react"
      : icons.includes(symbol)
        ? "@phosphor-icons/react"
        : "@aquarelle-ui/react" + (modules[symbol] ?? "");
    if (!imports.has(path)) imports.set(path, []);
    imports.get(path).push(types.includes(symbol) ? "type " + symbol : symbol);
  }
  const lines = Array.from(
    imports,
    ([path, names]) => "import { " + names.toSorted().join(", ") + ' } from "' + path + '";',
  );
  return (
    lines.toSorted().join("\n") +
    "\n\nexport function " +
    name +
    "Demo() {\n" +
    (setup && "  " + setup.replaceAll("\n", "\n  ") + "\n") +
    "  return (\n    " +
    jsx.replaceAll("\n", "\n    ") +
    "\n  );\n}"
  );
}
