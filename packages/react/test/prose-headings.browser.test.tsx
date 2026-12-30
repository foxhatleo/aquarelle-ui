import "../src/styles/styles.css";
import "../src/code/styles.css";
import "../../prose/src/styles.css";
import { expect, test } from "vitest";

import { CodeBlock } from "../src/code/index.js";
import { Card, Title } from "../src/index.js";
import { token } from "./contrast.js";
import { render } from "./render.js";

const box = (node: Element) => node.getBoundingClientRect();
const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
const size = (selector: string) => parseFloat(style(selector).fontSize);
/** The space above an element, up to whatever stands before it. */
const above = (id: string) => {
  const node = document.getElementById(id)!;
  return Math.round(box(node).top - box(node.previousElementSibling!).bottom);
};

const Article = (
  <article className="aq-prose">
    <h1>Report</h1>
    <h2 id="stacked-2">Methods</h2>
    <h3 id="stacked-3">Stations</h3>
    <p id="after-3">Read the gauge.</p>
    <h2 id="section">Results</h2>
    <p id="after-2">The level rose.</p>
    <h4 id="minor">North Jetty</h4>
    <p id="after-4">Two readings.</p>
    <h5 id="small">Morning</h5>
    <ul id="after-5">
      <li>14.68 m</li>
    </ul>
    <h6 id="last">Note</h6>
    <h6 id="stacked-6">Instrument</h6>
    <p id="after-6">The staff was wet.</p>
  </article>
);

test("the space above a heading follows its level, and its own margin sets the space below", async () => {
  await render(Article);
  const places = ["section", "minor", "small", "last"].map(above);
  expect(places).toEqual([32, 24, 24, 24]);
  const text = ["after-2", "after-3", "after-4", "after-5", "after-6"].map(above);
  expect(text).toEqual([12, 12, 8, 8, 8]);
  // A heading right below another one belongs to it.
  expect(["stacked-2", "stacked-3", "stacked-6"].map(above)).toEqual([12, 12, 8]);
});

test("no heading is smaller than the text it introduces", async () => {
  await render(Article);
  const sizes = ["h1", "h2", "h3", "h4", "h5", "h6"].map(size);
  expect(sizes.toSorted((a, b) => b - a)).toEqual(sizes);
  const text = size("article");
  expect(sizes[3]).toBeGreaterThan(text);
  expect(sizes.slice(4)).toEqual([text, text]);
  const faces = ["h1", "h2", "h3", "h4", "h5", "h6"].map((name) => style(name).fontFamily === style("p").fontFamily);
  expect(faces).toEqual([false, false, false, false, true, true]);
  expect(style("h5").color).toBe(token("--aq-text"));
  expect(style("h6").color).toBe(token("--aq-text-muted"));
});

test("a quote inside a quote keeps the size of the outer one", async () => {
  await render(
    <article className="aq-prose">
      <blockquote>
        Wait for low water.
        <blockquote>Which one?</blockquote>
      </blockquote>
    </article>,
  );
  expect(size("blockquote")).toBeGreaterThan(size("article"));
  expect(size("blockquote blockquote")).toBe(size("blockquote"));
});

test("article titles are set tighter, except in scripts that need their normal spacing", async () => {
  await render(
    <article className="aq-prose">
      <h1>Report</h1>
      <h1 lang="ar">تقرير</h1>
      <h1 lang="ja">報告</h1>
      <h2>
        Notes on <span lang="fa">ساحل</span>
      </h2>
      <h4>North Jetty</h4>
    </article>,
  );
  expect(parseFloat(style("h1").letterSpacing) / size("h1")).toBeCloseTo(-0.025, 3);
  expect(parseFloat(style("h2").letterSpacing) / size("h2")).toBeCloseTo(-0.015, 3);
  for (const name of ["h1[lang=ar]", "h1[lang=ja]", "h2 span", "h4"]) expect(style(name).letterSpacing).toBe("normal");
});

test("a component under a heading follows it as text does, and one with its own margin keeps it", async () => {
  await render(
    <article className="aq-prose">
      <h2>Import</h2>
      <CodeBlock id="code" source="a" />
      <h2>Stations</h2>
      <Card id="card" mt="xl">
        North Jetty
      </Card>
      <Title order={2}>Interface title</Title>
      <p id="text">It has no margin of its own.</p>
    </article>,
  );
  expect(above("code")).toBe(12);
  expect(above("card")).toBe(32);
  expect(above("text")).toBe(16);
});
