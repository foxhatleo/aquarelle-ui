import { expect, onTestFinished, test } from "vitest";
import { commands, page } from "vitest/browser";

import { NotificationQueue } from "../src/feedback/index.js";
import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Chip,
  ColorInput,
  Indicator,
  NavLink,
  Pagination,
  Progress,
  Radio,
  SegmentedControl,
  Slider,
  Switch,
  Tabs,
  TabsList,
  TabsTab,
  Timeline,
  TimelineItem,
} from "../src/index.js";
import { all, one, token } from "./contrast.js";
import { render } from "./render.js";

import "../src/feedback/styles.css";

async function print() {
  onTestFinished(() => commands.media("screen"));
  await commands.media("print");
}
const adjust = (element: Element) => getComputedStyle(element).getPropertyValue("print-color-adjust");

test("marks and fills that carry meaning print without the background setting", async () => {
  await render(
    <div data-testid="page">
      <ColorInput label="Marker" defaultValue="#c0392b" swatches={["#c0392b"]} defaultDropdownOpened />
      <ColorInput label="Track" />
      <Checkbox label="Tide" defaultChecked />
      <Checkbox label="Wind" indeterminate />
      <Radio label="Coast" defaultChecked />
      <Checkbox.Indicator checked />
      <Switch label="Alerts" defaultChecked />
      <Chip defaultChecked>Sand</Chip>
      <Badge>New</Badge>
      <Pagination total={3} defaultValue={2} />
      <SegmentedControl aria-label="View" data={["List", "Map"]} />
      <Slider aria-label="Depth" defaultValue={40} />
      <Progress aria-label="Import" value={60} />
      <Indicator label="3">Notes</Indicator>
      <Tabs variant="pills" defaultValue="log">
        <TabsList>
          <TabsTab value="log">Log</TabsTab>
        </TabsList>
      </Tabs>
      <Alert variant="filled" color="danger">
        Two rows have no date.
      </Alert>
      <Button variant="default" aria-pressed>
        Wrap
      </Button>
      <NavLink href="#log" label="Log" active />
      <NavLink component="button" label="North Jetty" active aria-pressed />
      <Avatar variant="filled">AK</Avatar>
      <Timeline active={0}>
        <TimelineItem bullet="1" title="Measured" />
      </Timeline>
      <p>Text</p>
    </div>,
  );
  await expect.element(page.getByRole("slider").first()).toBeVisible();
  await print();
  const parts = [
    ".aq-color-preview",
    ".aq-color-preview > *",
    "[data-swatch] > *",
    ".aq-choice",
    ".aq-choice-icon",
    ".aq-choice-indicator",
    ".aq-switch-track",
    ".aq-switch-track > *",
    ".aq-chip",
    ".aq-badge",
    ".aq-page[data-active]",
    ".aq-segment-mark",
    ".aq-slider-bar",
    ".aq-meter > *",
    ".aq-indicator",
    ".aq-tab[data-active]",
    ".aq-alert",
    "[aria-pressed]",
    ".aq-nav-link[data-active]",
    ".mantine-Avatar-placeholder",
    ".aq-bullet",
  ];
  for (const part of parts) {
    expect(all(part).length, part).toBeGreaterThan(0);
    for (const element of all(part)) expect.soft(adjust(element), part).toBe("exact");
  }
  // The page itself still saves ink.
  for (const element of [document.body, one("page"), document.querySelector("p")!])
    expect(adjust(element)).toBe("economy");
});

for (const appearance of ["light", "dark"] as const)
  test(`filled ${appearance} buttons print as dark words with an edge`, async () => {
    const colors = [{}, { color: "danger" }, { color: "warning" }] as const;
    await render(
      colors.map((color, i) => (
        <div key={i}>
          <Button {...color} className="action">
            Save
          </Button>
          <Button {...color} variant="filled" component="a" href="#save" className="action">
            Open
          </Button>
          <ActionIcon {...color} aria-label="Add" className="action">
            +
          </ActionIcon>
        </div>
      )),
      { appearance },
    );
    window.dispatchEvent(new Event("beforeprint"));
    onTestFinished(() => void window.dispatchEvent(new Event("afterprint")));
    await print();
    for (const button of all(".action"))
      await expect
        .poll(() => {
          const { color, backgroundColor, backgroundImage, borderTopColor, borderTopWidth } = getComputedStyle(button);
          return [color, backgroundColor, backgroundImage, borderTopColor, borderTopWidth];
        })
        .toEqual([token("--aq-text"), "rgba(0, 0, 0, 0)", "none", token("--aq-text"), "1px"]);
  });

test("floating notices do not print over the page, and inline ones print with it", async () => {
  const items = [{ id: "saved", tone: "success", message: "Survey saved" }] as const;
  await render(
    <>
      <NotificationQueue label="Floating" placement="bottom-end" items={items} />
      <NotificationQueue label="Inline" items={items} />
    </>,
  );
  const [inline, floating] = ["Inline", "Floating"].map((name) => document.querySelector(`ol[aria-label="${name}"]`)!);
  await print();
  expect(floating!.checkVisibility()).toBe(false);
  expect(inline!.checkVisibility()).toBe(true);
  await commands.media("screen");
  expect(floating!.checkVisibility()).toBe(true);
});
