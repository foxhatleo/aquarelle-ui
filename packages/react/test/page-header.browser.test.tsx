import { expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/workspace/styles.css";
import { PageHeader } from "../src/workspace/index.js";
import { render } from "./render.js";

test("the parent alone decides the space below a page header", async () => {
  await render(<PageHeader title="March notes" description="3 field notes" />);
  expect(getComputedStyle(document.querySelector(".aq-page-head")!).marginBlockEnd).toBe("0px");
});

test("words in the actions of a page header stay whole", async () => {
  await render(
    <PageHeader
      title="March notes"
      actions={
        <div className="action" style={{ inlineSize: "min-content" }}>
          Stations
        </div>
      }
    />,
  );
  const action = document.querySelector(".action")!;
  const range = document.createRange();
  range.selectNodeContents(action);
  expect(range.getClientRects()).toHaveLength(1);
});

test("a long word in a page title breaks instead of widening a narrow page", async () => {
  await page.viewport(320, 700);
  await render(
    <PageHeader title={"Beobachtungsstationsprotokoll".repeat(3)} description={"NW".repeat(60)} actions="Add" />,
  );
  const head = document.querySelector(".aq-page-head")!;
  expect(head.scrollWidth).toBeLessThanOrEqual(head.clientWidth);
});
