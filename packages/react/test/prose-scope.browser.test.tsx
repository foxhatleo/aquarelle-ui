import type { ComponentType, CSSProperties, ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";

import "../src/chat/styles.css";
import "../src/code/styles.css";
import "../src/data/styles.css";
import "../src/editorial/styles.css";
import "../src/feedback/styles.css";
import "../src/forms/styles.css";
import "../src/motion/styles.css";
import "../src/workspace/styles.css";
import "../../prose/src/styles.css";
import { CodeBlock, CodeTabs } from "../src/code/index.js";
import { DataTable } from "../src/data/index.js";
import { Callout, Figure } from "../src/editorial/index.js";
import { Badge, EmptyState, ScrollRegion, Stack, Text } from "../src/index.js";
import { render } from "./render.js";

// The catalog has one example for each public component, and its own checks keep that list complete.
const examples = import.meta.glob<{ Example: ComponentType; defaults?: object }>([
  "../../../apps/storybook/src/components/*.tsx",
  "!**/*.stories.tsx",
]);
// These draw no element of their own or hold the text of the article, so what they contain is styled like the rest.
const open = ["box", "callout", "figure", "focus-trap", "portal", "scroll-region"];

const article: CSSProperties = {
  position: "relative",
  maxInlineSize: "var(--aq-reading-measure)",
  font: "var(--aq-reading-size)/var(--aq-reading-leading) var(--aq-font-sans)",
  color: "var(--aq-text)",
  overflowWrap: "anywhere",
};
/** Every computed style below the element. An article may set the space above and below a component. */
const read = (parent: Element) =>
  [...parent.querySelectorAll("*")].map((node) => {
    const style = getComputedStyle(node);
    const outer = node.parentElement === parent;
    return [...style]
      .filter((name) => !(outer && /^margin-(block|top|bottom)/.test(name)))
      .map((name) => [name, style.getPropertyValue(name)].join(": "));
  });

for (const [file, load] of Object.entries(examples)) {
  const name = file.replace(/.*\/|\.tsx$/g, "");
  if (open.includes(name)) continue;
  test(`an article leaves ${name} alone`, async () => {
    const { Example, defaults } = await load();
    const { container } = await render(
      <>
        <article style={article}>
          <Example {...defaults} />
        </article>
        <article className="aq-prose" style={{ position: "relative" }}>
          <Example {...defaults} />
        </article>
      </>,
    );
    const [plain, prose] = [...container.querySelectorAll("article")].filter(
      (node) => node.parentElement === container,
    );
    const before = read(plain!);
    const changes = read(prose!).flatMap((styles, i) =>
      styles.flatMap((style, j) => (style === before[i]![j] ? [] : [`${before[i]![j]} became ${style}`])),
    );
    expect(changes).toEqual([]);
  });
}

const box = (node: Element) => node.getBoundingClientRect();
/** The space between each child and the next. */
const gaps = (parent: Element) =>
  [...parent.children].slice(1).map((node, i) => Math.round(box(node).top - box(parent.children[i]!).bottom));

// The stylesheets tie in one layer, so an application that loads them the other way round must get the same page.
for (const first of ["prose", "components"])
  test(`blocks in an article keep the same space with the ${first} styles first`, async () => {
    const sheet = [...document.querySelectorAll("style")].find((node) => node.textContent!.includes(".aq-prose"))!;
    const next = sheet.nextSibling;
    const parent = sheet.parentNode!;
    onTestFinished(() => void parent.insertBefore(sheet, next));
    if (first === "prose") document.head.prepend(sheet);
    else document.head.append(sheet);
    const { container } = await render(
      <article className="aq-prose">
        <p>Read the gauge.</p>
        <Callout title="Tide">Wait for low water.</Callout>
        <Callout title="Wind">Shelter the gauge.</Callout>
        <CodeBlock source="a" />
        <EmptyState title="No readings" order={2}>
          Add the first one.
        </EmptyState>
        <Figure caption="West pier">
          <img alt="" width="20" height="20" />
        </Figure>
        <CodeTabs label="Files" files={[{ filename: "a.csv", source: "a" }]} />
        <ScrollRegion label="Stations">
          <table>
            <tbody>
              <tr>
                <td>North</td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
        <DataTable
          caption="Samples"
          columns={[{ id: "name", label: "Station", value: (name: string) => name }]}
          rows={["Pier"]}
          getId={(name) => name}
          rowLabel={(name) => name}
        />
        <p>Then compare.</p>
      </article>,
    );
    const root = container.querySelector("article")!;
    expect(gaps(root)).toEqual(Array(9).fill(16));
    // The margins of neighbors overlap, which would hide a block that has none.
    const margins = [...root.children].slice(1, -1).map((node) => {
      const { marginTop, marginBottom } = getComputedStyle(node);
      return [node.className, marginTop, marginBottom];
    });
    expect(margins).toEqual(margins.map(([name]) => [name, "16px", "16px"]));
    const figure = getComputedStyle(root.querySelector("figure")!);
    expect([figure.marginLeft, figure.marginRight]).toEqual(["0px", "0px"]);
  });

test("a component in a layout keeps the gap of that layout", async () => {
  const blocks = (
    <>
      <Stack gap="md">
        <CodeBlock source="a" />
        <CodeBlock source="b" />
        <Callout title="Tide">Wait for low water.</Callout>
      </Stack>
      <CodeTabs label="Files" files={[{ filename: "a.csv", source: "a" }]} />
    </>
  );
  const { container } = await render(
    <>
      <article style={article}>{blocks}</article>
      <article className="aq-prose">{blocks}</article>
    </>,
  );
  const [plain, prose] = container.querySelectorAll("article");
  const stack = (parent: Element) => gaps(parent.querySelector(".mantine-Stack-root")!);
  const code = (parent: Element) => box(parent.querySelector("[role=tabpanel] .aq-snippet")!).top;
  const tabs = (parent: Element) => code(parent) - box(parent.querySelector("[role=tablist]")!).bottom;
  expect(stack(plain!)).toEqual([16, 16]);
  expect(stack(prose!)).toEqual([16, 16]);
  expect(tabs(prose!)).toBe(tabs(plain!));
});

test("wrapped code fits its block in an article", async () => {
  const { container } = await render(
    <article className="aq-prose" style={{ inlineSize: 300 }}>
      <CodeBlock defaultWrap source={'import { AppearanceScript, getDocumentProps } from "@aquarelle-ui/react/ssr";'} />
    </article>,
  );
  const region = container.querySelector(".aq-scroll-region")!;
  expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth);
  expect(getComputedStyle(region.querySelector("pre")!).borderTopWidth).toBe("0px");
});

test("a link keeps the text color of its filled badge", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <Badge component="a" href="#a" variant="filled">
        Reviewed
      </Badge>
      <Badge variant="filled">Reviewed</Badge>
    </article>,
  );
  const [link, plain] = [...container.querySelectorAll(".aq-badge")].map((node) => getComputedStyle(node));
  expect(link!.color).toBe(plain!.color);
  expect(link!.textDecorationLine).toBe("none");
});

test("article text starts again inside a component and stops at aq-not-prose", async () => {
  const link = (id: string): ReactNode => (
    <p id={id}>
      <a href="#a">Log</a>
    </p>
  );
  const { container } = await render(
    <Stack component="article" className="aq-prose">
      {link("article")}
      <div className="aq-not-prose">{link("off")}</div>
      <Stack>
        <Text>
          <a href="#a">Log</a>
        </Text>
        <div className="aq-prose">{link("again")}</div>
      </Stack>
      <Callout title="Tide">{link("callout")}</Callout>
    </Stack>,
  );
  const color = (id: string) => getComputedStyle(container.querySelector(`#${id} a`)!).color;
  expect(color("off")).not.toBe(color("article"));
  expect(color("again")).toBe(color("article"));
  expect(color("callout")).toBe(color("article"));
});
