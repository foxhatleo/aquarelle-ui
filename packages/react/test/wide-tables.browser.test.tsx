import "../src/workspace/styles.css";
import "../src/data/styles.css";
import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { Group, ScrollRegion, Table } from "../src/index.js";
import { AppShell, SplitView } from "../src/workspace/index.js";
import { render } from "./render.js";

const row = ["Reference", "Enterprise", "Northumberland", "Unreachable", "Replacement", "Temperature"];
const wide = (
  <ScrollRegion label="Accounts">
    <Table>
      <Table.Tbody>
        <Table.Tr>
          {row.map((text) => (
            <Table.Td key={text}>
              <span>{text}</span>
            </Table.Td>
          ))}
        </Table.Tr>
      </Table.Tbody>
    </Table>
  </ScrollRegion>
);
const shell = (children: ReactNode) => <AppShell sidebar={<a href="#records">Records</a>}>{children}</AppShell>;

test.each([
  ["AppShell", shell(wide)],
  [
    "SplitView",
    <SplitView key="split" label="Resize" primary={wide}>
      Details
    </SplitView>,
  ],
  [
    "a container that breaks anywhere",
    <div key="anywhere" style={{ overflowWrap: "anywhere" }}>
      {wide}
    </div>,
  ],
])("a wide table inside %s scrolls and keeps its words whole", async (_, screen) => {
  await page.viewport(375, 800);
  await render(screen);
  const region = document.querySelector<HTMLElement>(".aq-scroll-region")!;
  expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
  const lines = Array.from(region.querySelectorAll("span"), (text) => text.getClientRects().length);
  expect(lines).toEqual(row.map(() => 1));
  expect(document.scrollingElement!.scrollWidth).toBeLessThanOrEqual(375);
});

test.each([
  ["AppShell", shell],
  [
    "SplitView",
    (children: ReactNode) => (
      <SplitView label="Resize" primary={children}>
        Details
      </SplitView>
    ),
  ],
])("a short word in %s stays whole beside longer text", async (_, within) => {
  await page.viewport(375, 800);
  await render(
    within(
      <Group wrap="nowrap">
        <span>Readings from the northern stations, sorted by date and then by depth.</span>
        <strong>Unreachable</strong>
      </Group>,
    ),
  );
  expect(document.querySelector("strong")!.getBoundingClientRect().height).toBeLessThan(32);
});

test("a long word in a shell still breaks instead of widening the page", async () => {
  await page.viewport(375, 800);
  await render(shell(<p>{"Donaudampfschifffahrtsgesellschaft".repeat(3)}</p>));
  expect(document.scrollingElement!.scrollWidth).toBeLessThanOrEqual(375);
});
