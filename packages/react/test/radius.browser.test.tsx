import { expect, test } from "vitest";

import "../src/chat/styles.css";
import "../src/code/styles.css";
import "../src/editorial/styles.css";
import "../src/feedback/styles.css";
import "../src/forms/styles.css";
import "../src/workspace/styles.css";
import "../../prose/src/styles.css";
import { Chat, Composer, useChatSession } from "../src/chat/index.js";
import { CodeBlock } from "../src/code/index.js";
import { Callout } from "../src/editorial/index.js";
import { NotificationQueue } from "../src/feedback/index.js";
import { UploadQueue } from "../src/forms/index.js";
import {
  BackgroundImage,
  Button,
  Card,
  Drawer,
  EmptyState,
  Image,
  Menu,
  Modal,
  Select,
  SkipLink,
  StatusIndicator,
} from "../src/index.js";
import { CommandPalette } from "../src/workspace/index.js";
import { instant, render } from "./render.js";

const noop = () => {};
const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
// The other side of a Callout is square, because it holds the bar.
const corner = (selector: string) => style(selector).borderStartEndRadius;
const corners = (names: Record<string, string>) =>
  Object.fromEntries(Object.entries(names).map(([name, selector]) => [name, corner(selector)]));
const every = (names: Record<string, string>, value: string) =>
  Object.fromEntries(Object.keys(names).map((name) => [name, value]));

const messages = [
  { id: "1", author: "user" as const, parts: [{ type: "text" as const, text: "Compare depths" }] },
  { id: "2", author: "assistant" as const, parts: [{ type: "text" as const, text: "North Jetty is deeper." }] },
];
function Conversation() {
  const session = useChatSession(async function* () {}, messages);
  return <Chat {...session} suggestions={["Summarize July"]} />;
}
const controls = {
  button: ".button",
  picker: ".aq-upload-picker",
  callout: ".aq-callout",
  code: ".aq-snippet",
  status: ".aq-status",
  notice: ".aq-notices > li",
  "skip link": ".aq-skip-link",
  "native code": ".aq-prose pre",
  "send button": ".aq-prompt .aq-action",
};
const panels = { "empty state": ".aq-empty", composer: ".aq-prompt", question: '.aq-turn[data-author="user"]' };
const page = (
  <>
    <SkipLink href="#main">Skip</SkipLink>
    <Button className="button">Save</Button>
    <UploadQueue
      label="Field notes"
      items={[]}
      onAdd={noop}
      onCancel={noop}
      onRetry={noop}
      onRemove={noop}
      onReset={noop}
    />
    <Callout title="Tide">Wait for low water.</Callout>
    <CodeBlock source="a" />
    <StatusIndicator tone="success">Approved</StatusIndicator>
    <NotificationQueue defaultItems={[{ id: "a", message: "Saved", tone: "success" }]} />
    <EmptyState title="No readings" order={2}>
      Add the first one.
    </EmptyState>
    <article className="aq-prose">
      <pre>14.68</pre>
    </article>
    <Conversation />
  </>
);

for (const [radius, control, panel, item] of [
  ["xs", "4px", "6px", "0px"],
  ["md", "8px", "12px", "4px"],
  ["xl", "16px", "16px", "12px"],
] as const) {
  test(`every component follows the provider at ${radius}`, async () => {
    await render(page, { radius });
    expect(corners(controls)).toEqual(every(controls, control));
    expect(corners(panels)).toEqual(every(panels, panel));
  });

  test(`rows inside a floating panel are concentric with it at ${radius}`, async () => {
    await render(
      <>
        <Menu defaultOpened {...instant}>
          <Menu.Target>
            <button type="button">Actions</button>
          </Menu.Target>
          <Menu.Dropdown className="menu">
            <Menu.Item className="item">Archive</Menu.Item>
          </Menu.Dropdown>
        </Menu>
        <Select aria-label="Tide" data={["High", "Low"]} defaultDropdownOpened />
      </>,
      { radius },
    );
    await expect.poll(() => document.querySelectorAll(".item, .aq-option").length).toBe(3);
    expect([corner(".menu"), corner(".item")]).toEqual([control, item]);
    expect([corner(".aq-options-panel"), corner(".aq-option")]).toEqual([control, item]);
  });

  test(`a dialog has the corners of a panel at ${radius} and a drawer stays square`, async () => {
    await render(
      <>
        <Modal opened onClose={noop} title="Review" {...instant} classNames={{ content: "modal", header: "header" }} />
        <Drawer opened onClose={noop} title="Filters" {...instant} classNames={{ content: "drawer" }} />
        <CommandPalette defaultOpened commands={[{ id: "print", label: "Print", run: noop }]} />
      </>,
      { radius },
    );
    expect([corner(".modal"), corner(".header"), corner(".drawer")]).toEqual([panel, panel, "0px"]);
    expect(corner("[role=option]")).toBe(control);
  });
}

test("a picture has the corners of a control, and those of the card when it fills a section", async () => {
  const pictures = (
    <>
      <Image alt="" src="" />
      <BackgroundImage src="" />
    </>
  );
  await render(
    <>
      <div className="alone">{pictures}</div>
      <Card className="card">
        <Card.Section className="section">{pictures}</Card.Section>
        {pictures}
      </Card>
    </>,
    { radius: "lg" },
  );
  const found = (selector: string) =>
    Array.from(document.querySelectorAll(selector), (element) => getComputedStyle(element).borderStartEndRadius);
  const parts = ":is(.mantine-Image-root, .mantine-BackgroundImage-root)";
  expect(found(`.alone > ${parts}`)).toEqual(["12px", "12px"]);
  expect(found(`.card > ${parts}`)).toEqual(["12px", "12px"]);
  expect(found(`.section > ${parts}`)).toEqual(["0px", "0px"]);
});

test("a dialog that fills the screen has no corners", async () => {
  const shown = { opened: true, onClose: noop, title: "Review", ...instant };
  await render(
    <>
      <Modal {...shown} fullScreen classNames={{ content: "full", header: "full-header" }} />
    </>,
  );
  expect([corner(".full"), corner(".full-header")]).toEqual(["0px", "0px"]);
});

test("the button back to the latest message is a pill at every height", async () => {
  const history = Array.from({ length: 30 }, (_, id) => ({ ...messages[0]!, id: String(id) }));
  await render(<Chat stream={async function* () {}} defaultMessages={history} />, { radius: "xs" });
  document.querySelector(".aq-transcript")!.scrollTop = 0;
  await expect.poll(() => document.querySelector(".aq-latest")).not.toBeNull();
  const latest = document.querySelector<HTMLElement>(".aq-latest")!;
  // Touch makes it taller.
  latest.style.minHeight = "44px";
  expect(parseFloat(getComputedStyle(latest).borderStartStartRadius)).toBeGreaterThanOrEqual(22);
});

test("suggestions stay pills beside a square composer", async () => {
  await render(
    <Composer suggestions={["Summarize July"]} status="idle" onSend={() => true} onStop={noop} onRetry={noop} />,
    { radius: "xs" },
  );
  const chip = document.querySelector<HTMLElement>(".aq-compose .aq-button")!;
  expect(parseFloat(getComputedStyle(chip).borderStartStartRadius)).toBeGreaterThanOrEqual(chip.offsetHeight / 2);
  // The words stay clear of the round ends.
  expect(getComputedStyle(chip).paddingInline).toBe("12px");
  // Touch makes it taller.
  chip.style.minHeight = "44px";
  expect(parseFloat(getComputedStyle(chip).borderStartStartRadius)).toBeGreaterThanOrEqual(22);
});
