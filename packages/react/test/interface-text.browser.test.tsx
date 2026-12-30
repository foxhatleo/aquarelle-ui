import "../../prose/src/styles.css";
import "../src/chat/styles.css";
import "../src/data/styles.css";
import "../src/forms/styles.css";
import { expect, onTestFinished, test } from "vitest";

import { ChatMessage } from "../src/chat/index.js";
import { DataTable } from "../src/data/index.js";
import { ErrorSummary } from "../src/forms/index.js";
import {
  Accordion,
  Anchor,
  Breadcrumbs,
  Button,
  Card,
  Code,
  EmptyState,
  List,
  MultiSelect,
  NavLink,
  Paper,
  Radio,
  SkipLink,
  Table,
  Tabs,
  Text,
  Timeline,
  UnstyledButton,
} from "../src/index.js";
import { all } from "./contrast.js";
import { render } from "./render.js";

/** The size and line height of the element that holds each `<i>`. Firefox keeps a height in sixtieths of a pixel. */
const looks = (root = document.body) =>
  Object.fromEntries(
    Array.from(root.querySelectorAll("i"), (mark) => {
      const { fontSize, lineHeight } = getComputedStyle(mark.parentElement!);
      return [mark.textContent, `${fontSize}/${Math.round(parseFloat(lineHeight) * 10) / 10}px`];
    }),
  );

test("interface text without a size is 14px on lines of 21px", async () => {
  await render(
    <>
      <p>
        <i>native</i>
      </p>
      <output>
        <i>output</i>
      </output>
      <SkipLink href="#main">
        <i>skip</i>
      </SkipLink>
      <Text>
        <i>text</i>
      </Text>
      <Anchor href="#a">
        <i>link</i>
      </Anchor>
      <UnstyledButton>
        <i>button</i>
      </UnstyledButton>
      <Card>
        <i>card</i>
      </Card>
      <Paper>
        <i>paper</i>
      </Paper>
      <List>
        <List.Item>
          <i>item</i>
        </List.Item>
      </List>
      <Breadcrumbs>
        <Anchor href="#b">
          <i>crumb</i>
        </Anchor>
        <span>
          <i>page</i>
        </span>
      </Breadcrumbs>
      <Tabs defaultValue="a">
        <Tabs.Panel value="a">
          <i>panel</i>
        </Tabs.Panel>
      </Tabs>
      <Accordion defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Control>
            <i>control</i>
          </Accordion.Control>
          <Accordion.Panel>
            <i>content</i>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
      <Radio.Card value="a">
        <i>choice</i>
      </Radio.Card>
      <Timeline>
        <Timeline.Item>
          <i>event</i>
        </Timeline.Item>
      </Timeline>
      <Table>
        <Table.Caption>
          <i>caption</i>
        </Table.Caption>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td>
              <i>cell</i>
            </Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>
      <DataTable caption="Records" rows={[]} columns={[]} getId={() => ""} />
      <EmptyState title="Empty" order={2}>
        <i>empty</i>
      </EmptyState>
      <ErrorSummary title={<i>errors</i>} errors={[{ id: "a", message: "Enter a depth" }]} />
    </>,
  );
  const found = looks();
  const title = getComputedStyle(document.querySelector(".aq-collection .aq-table-caption")!);
  expect([title.fontSize, title.lineHeight]).toEqual(["14px", "21px"]);
  expect(Object.keys(found)).toHaveLength(all("i").length);
  expect(found).toEqual(Object.fromEntries(Object.keys(found).map((name) => [name, "14px/21px"])));
});

test("a button with a size of its own keeps it", async () => {
  await render(
    <>
      <Button size="lg">
        <i>large</i>
      </Button>
      <Button size="xs">
        <i>small</i>
      </Button>
      <NavLink label="Notes" description={<i>description</i>} />
      <MultiSelect aria-label="Stations" data={["Pier"]} defaultValue={["Pier"]} />
    </>,
  );
  const sizes = Object.values(looks()).map((look) => look.split("/")[0]);
  expect(sizes).toEqual(["18px", "12px", "12px"]);
  // The cross follows the words beside it.
  const [pill, cross] = [".mantine-Pill-root", ".mantine-Pill-remove"].map((part) =>
    getComputedStyle(document.querySelector(part)!),
  );
  expect(cross!.fontSize).toBe(pill!.fontSize);
});

test("a size, an article and a message keep their own text", async () => {
  await render(
    <>
      <Text size="md">
        <i>medium</i>
      </Text>
      <Text size="lg">
        A long <Anchor href="#a">{<i>link in large text</i>}</Anchor>
      </Text>
      <Anchor href="#a" size="xs">
        <i>small link</i>
      </Anchor>
      <article className="aq-prose">
        <p>
          <i>article</i>
        </p>
        <Anchor href="#a">
          <i>link in an article</i>
        </Anchor>
      </article>
      <ChatMessage
        message={{ id: "1", author: "assistant", parts: [{ type: "text", text: "Low water" }] }}
        renderPart={() => <i>message</i>}
      />
    </>,
  );
  const { message, ...rest } = looks();
  expect(message).toMatch(/^16px/);
  expect(rest).toEqual({
    medium: "16px/24px",
    "link in large text": "18px/27px",
    "small link": "12px/18px",
    article: "17px/29.2px",
    "link in an article": "17px/29.2px",
  });
});

test("interface text follows the font size of the browser", async () => {
  document.documentElement.style.fontSize = "200%";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  await render(
    <>
      <p>
        <i>native</i>
      </p>
      <Text>
        <i>text</i>
      </Text>
    </>,
  );
  expect(looks()).toEqual({ native: "28px/42px", text: "28px/42px" });
});

test("inline code follows the size of its text and leaves space between two lines", async () => {
  const { container } = await render(
    <>
      <Text>
        Send <Code>survey.depth</Code>
        <br />
        or <Code>survey.date</Code>
      </Text>
      <Text size="md">
        <Code>large</Code>
      </Text>
      <Code block>block</Code>
    </>,
  );
  const [first, second, large, block] = Array.from(container.querySelectorAll("code, pre"));
  const size = (code: Element) => parseFloat(getComputedStyle(code).fontSize);
  expect(size(first!)).toBeCloseTo(13, 1);
  expect(size(large!)).toBeCloseTo(14.9, 1);
  expect(size(block!)).toBe(12);
  expect(second!.getBoundingClientRect().top - first!.getBoundingClientRect().bottom).toBeGreaterThan(1.5);
});
