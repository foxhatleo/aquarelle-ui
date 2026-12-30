import {
  Accordion,
  ActionIcon,
  Alert,
  Anchor,
  Avatar,
  Badge,
  type BadgeProps,
  Box,
  Button,
  type ButtonProps,
  Card,
  Checkbox,
  Chip,
  ColorInput,
  Combobox,
  Divider,
  FileInput,
  Grid,
  Group,
  Image,
  Indicator,
  type LineColor,
  Loader,
  Menu,
  Modal,
  MultiSelect,
  NativeSelect,
  NavLink,
  NumberInput,
  Pagination,
  Paper,
  Popover,
  Progress,
  RingProgress,
  ScrollArea,
  SegmentedControl,
  Select,
  Skeleton,
  Slider,
  Stack,
  Stepper,
  type SurfaceColor,
  Switch,
  Table,
  TableTd,
  Tabs,
  Text,
  type TextColor,
  TextInput,
  type TextInputProps,
  Timeline,
  Title,
  type Tone,
  Tooltip,
  UnstyledButton,
} from "@aquarelle-ui/react";
import type { Accent } from "@aquarelle-ui/react";
import { type ComponentProps, createRef, type HTMLAttributes, type ReactNode } from "react";

// A component takes what decides its behavior, its size and its place.
const place = { m: "sm", mx: "auto", w: "100%", maw: 320, mih: 40, pos: "relative", top: 0, flex: 1 } as const;
const visible = { hiddenFrom: "sm", lightHidden: true, display: "block" } as const;
const own = { className: "wide", style: { "--gap": "1rem", gridArea: "main" }, id: "main", "data-row": 4 };
const words: HTMLAttributes<HTMLElement> = { title: "Notes", onClick: () => {}, "aria-label": "Notes", color: "red" };
export const kept = (
  <>
    <Button
      size="lg"
      variant="light"
      color="danger"
      {...place}
      {...visible}
      {...own}
      fullWidth
      loaderProps={{ size: 1 }}
    >
      Delete
    </Button>
    <Card withBorder padding="lg" {...place} {...visible} {...own} {...words}>
      <Card.Section p="md" bg="surface" inheritPadding>
        <Image src="/jetty.jpg" alt="" h={160} />
      </Card.Section>
    </Card>
    <Badge variant="dot" color="jade" classNames={{ label: "wide" }} component="a" href="#reef">
      Reef
    </Badge>
    <Modal opened onClose={() => {}} size="xl" zIndex={400} closeButtonProps={{ "aria-label": "Close" }} />
    <Table highlightOnHover withTableBorder verticalSpacing="lg">
      <Table.Tbody>
        <Table.Tr>
          <Table.Td ta="end" colSpan={2} />
          <TableTd ta={{ base: "start", sm: "end" }} rowSpan={2} />
        </Table.Tr>
      </Table.Tbody>
    </Table>
    <TextInput classNames={{ input: "aq-identifier" }} leftSectionWidth={40} wrapperProps={{ "data-row": 4 }} />
    <MultiSelect variant="filled" data={["Sand"]} comboboxProps={{ position: "top", withinPortal: false }} />
    <NativeSelect variant="unstyled" data={["Sand"]} />
    <NavLink href="#log" label="Log" active />
    <Skeleton h={20} circle />
  </>
);

// The building blocks take every style prop. Their colors have the names of roles, tones and accents.
const type = { p: "lg", fz: "sm", fw: 600, ta: "end", lh: 1.5, bdrs: "md", opacity: 0.5 } as const;
export const blocks = (
  <>
    <Box
      {...type}
      {...place}
      bg="accent-subtle"
      bd="1px solid border"
      component="section"
      ref={createRef<HTMLElement>()}
    />
    <Stack {...type} gap="xs" c="text-muted" hiddenFrom="sm" />
    <Group {...type} justify="end" bg={{ base: "bg", sm: "surface" }} />
    <Grid {...type}>
      <Grid.Col span={{ base: 12, sm: 6 }} {...type} />
    </Grid>
    <Paper {...type} withBorder shadow="lg" />
    <Text {...type} c="danger" component="output" truncate />
    <Title order={2} {...type} c={{ base: "text", sm: "rose" }} />
    <Anchor href="#log" {...type} target="_blank" />
    <UnstyledButton {...type} bd="1px dashed danger-border" onClick={(event) => event.currentTarget.focus()} />
  </>
);

const tones: Tone[] = ["neutral", "info", "success", "warning", "danger"];
const accents: Accent[] = [
  "aqua",
  "rose",
  "coral",
  "clay",
  "amber",
  "olive",
  "sage",
  "jade",
  "lagoon",
  "indigo",
  "iris",
];
export const named: { text: TextColor[]; surfaces: SurfaceColor[]; lines: LineColor[] } = {
  text: [...tones, ...accents, "plum", "text", "text-muted", "on-accent"],
  surfaces: ["surface-raised", "danger-bg", "transparent"],
  lines: ["border-control", "info-border"],
};
export const colored = tones.map((tone) => (
  <Alert key={tone} color={tone} title={<Badge color={tone}>Late</Badge>}>
    <ActionIcon color={tone} aria-label="Dismiss" />
    <Menu.Item color={tone} />
    <Menu.Sub.Item color={tone} />
  </Alert>
));
export const categories = accents.map((accent) => (
  <Indicator key={accent} color={accent}>
    <Avatar color={accent} />
    <Avatar color="initials" name="Mara Lind" />
    <Checkbox color={accent} />
    <Checkbox.Indicator color={accent} />
    <Chip color={accent}>Sand</Chip>
    <Switch color={accent} />
    <Slider color={accent} />
    <Loader color={accent} />
    <Progress.Section color={accent} value={4} />
    <RingProgress sections={[{ value: 4, color: accent, tooltip: "Sand" }]} />
    <Timeline.Item color={accent} />
    <Stepper.Step color={accent} />
  </Indicator>
));
// A color that people choose is data.
export const chosen = <ColorInput defaultValue="#c0392b" swatches={["red", "#fff"]} />;

// Values keep their types, and so do refs and the attributes of another element.
function Link(props: { to: string; color?: "own"; children?: ReactNode }) {
  return <a href={props.to}>{props.children}</a>;
}
export const typed = (
  <>
    <Card component={Link} to="/drafts" />
    <Button component="label" htmlFor="file" ref={createRef<HTMLLabelElement>()} />
    <Select data={[{ value: 4, label: "4 m" }]} onChange={(depth) => depth?.toFixed(1)} />
    <MultiSelect data={["a", "b"] as const} onChange={(values: ("a" | "b")[]) => values} />
    <SegmentedControl data={[{ value: true, label: "On" }]} onChange={(on) => on === true} />
    <FileInput multiple onChange={(files) => files.map((file) => file.name)} />
    <Accordion multiple defaultValue={["a"]} onChange={(open) => open.length} />
    <Checkbox.Group onChange={(values: string[]) => values}>Tides</Checkbox.Group>
    <NumberInput onChange={(value) => (typeof value === "number" ? value.toFixed(1) : value)} />
    <Tabs.List ref={createRef<HTMLDivElement>()} grow>
      Tides
    </Tabs.List>
    <Combobox.Option value="sand" onClick={(event) => event.currentTarget.id} />
  </>
);
// A wrapper passes on the props of a component, or the attributes of its element without the old `color`.
export const Save = (props: ComponentProps<typeof Button<"button">>) => <Button {...props} type="submit" />;
export const Drop = (props: Omit<ComponentProps<"button">, "color">) => <Button {...props} color="danger" />;
const Reef = Badge.withProps({ color: "jade" });
export const presets = [<Reef key="a" size="lg" />, <Reef key="b" component="a" href="#reef" />];
const Depth = Select.withProps({ size: "lg", clearable: true });
const Sections = Accordion.withProps({ variant: "separated" });
export const lists = [<Depth key="a" data={["4 m"]} onChange={(depth) => depth?.trim()} />, <Sections key="b" />];
const themed = [Button.extend({ defaultProps: { size: "lg" } }), TextInput.extend({ classNames: { input: "a" } })];

// Decoration belongs to the design.
// @ts-expect-error The provider sets the corners.
export const corners = <Button radius="xl" />;
// @ts-expect-error A section has none of its own either.
export const partCorners = <Tabs.Tab value="log" radius="xl" />;
// @ts-expect-error The provider sets the corners.
export const pictureCorners = <Image src="/jetty.jpg" alt="" radius="xl" />;
// @ts-expect-error A card rests on the page.
export const raised = <Card shadow="lg" />;
// @ts-expect-error A shadow has one of three heights.
export const lifted = <Paper shadow="0 0 4px red" />;
// @ts-expect-error No variant is a gradient.
export const gradientVariant = <Button variant="gradient" />;
// @ts-expect-error No component has a gradient.
export const gradient = <Badge gradient={{ from: "aqua", to: "jade" }} />;
// @ts-expect-error A theme cannot add variants.
export const ownVariant: ButtonProps["variant"] = "loud";
// @ts-expect-error The label of a fill is always readable.
export const contrast = <Avatar autoContrast />;
// @ts-expect-error Rows have lines between them.
export const stripes = <Table striped />;
// @ts-expect-error A bar has one fill.
export const stripedBar = <Progress value={4} animated />;
// @ts-expect-error A floating panel has no arrow.
export const arrow = <Popover withArrow />;
// @ts-expect-error A floating panel has no arrow.
export const arrowSize = <Tooltip label="Add" arrowSize={8} />;
// @ts-expect-error The size of a ring decides how thick it is.
export const ringLine = <RingProgress sections={[]} thickness={4} />;
// @ts-expect-error The motion tokens decide how long a movement takes.
export const time = <Modal opened onClose={() => {}} transitionProps={{ duration: 400 }} />;
// @ts-expect-error The native scrollbar keeps its size.
export const scrollbar = <ScrollArea scrollbarSize={4} />;
// @ts-expect-error The size of a slider decides that of its thumb.
export const thumb = <Slider thumbSize={14} />;
// @ts-expect-error The mark takes the ink of the fill.
export const markColor = <Checkbox iconColor="danger" />;
// @ts-expect-error A line has one width and one color.
export const line = <Divider size="lg" />;
// @ts-expect-error The design decides how close the numbers stand.
export const gap = <Pagination total={4} gap="xl" />;

// How Mantine builds a component is not part of the interface.
// @ts-expect-error Use classNames.
export const styles = <TextInput styles={{ input: { color: "red" } }} />;
// @ts-expect-error Use classNames or a rule in CSS.
export const variables = <Button vars={() => ({ root: {} })} />;
// @ts-expect-error A component always has its styles.
export const bare = <Stack unstyled />;
// @ts-expect-error Use a data attribute.
export const modifiers = <Box mod={{ open: true }} />;
// @ts-expect-error Pass attributes to the part itself.
export const attributes = <Menu attributes={{ dropdown: { id: "menu" } }} />;
// @ts-expect-error Names with underscores are internal.
export const internal = <Group __vars={{}} />;

// Colors have names.
// @ts-expect-error Red is no status.
export const red = <Button color="red" />;
// @ts-expect-error An action takes a tone, because an accent has no meaning.
export const accentAction = <Button color="rose" />;
// @ts-expect-error A message has a tone.
export const accentAlert = <Alert color="rose" />;
// @ts-expect-error No steps of a ramp.
export const step: BadgeProps["color"] = "blue.6";
// @ts-expect-error No other CSS color.
export const hex = <Badge color="#123456" />;
// @ts-expect-error No variable either.
export const variable = <Progress.Section value={4} color="var(--aq-danger)" />;
// @ts-expect-error A section of a ring takes the same names.
export const ringColor = <RingProgress sections={[{ value: 4, color: "teal" }]} />;
// @ts-expect-error Navigation follows the accent.
export const pages = <Pagination total={4} color="danger" />;
// @ts-expect-error The attribute that HTML had for it is no way around.
export const oldColor = <Card color="red" />;
// @ts-expect-error Text has names for its colors.
export const textColor = <Text c="dimmed" />;
// @ts-expect-error A fill has a name.
export const fill = <Paper bg="white" />;
// @ts-expect-error A line has a name.
export const border = <Box bd="1px solid red" />;

// Style props that change the look belong to the building blocks.
// @ts-expect-error Put a Box inside the panel.
export const padded = <Tabs.Panel value="log" p="lg" />;
// @ts-expect-error A label has the weight of its component.
export const weight = <Button fw={400} />;
// @ts-expect-error HTML has left these to CSS.
export const cells = <Table cellPadding={4} />;
// @ts-expect-error HTML has left these to CSS.
export const cellFill = <Table.Td align="right" />;
// @ts-expect-error Use the `w` of the table.
export const tableWidth = <Table width={300} />;

// The props that a component hands to its parts follow the same rules.
// @ts-expect-error The corners of the button in the title bar.
export const closeCorners = <Modal opened onClose={() => {}} closeButtonProps={{ radius: 0 }} />;
// @ts-expect-error The corners of the list.
export const listCorners = <Select data={[]} comboboxProps={{ shadow: "lg" }} />;
// @ts-expect-error The color of the loader.
export const loaderColor: TextInputProps["loaderProps"] = { color: "red" };
// @ts-expect-error The corners of the button inside the field. Mantine accepts any prop here.
export const pickCorners = <ColorInput eyeDropperButtonProps={{ radius: 0 }} />;
// @ts-expect-error A preset takes the same props.
const preset = Badge.withProps({ radius: 0 });
// @ts-expect-error A theme entry takes the same props.
const theme = Button.extend({ defaultProps: { radius: 0 } });
export const entries = [themed, preset, theme].length;
