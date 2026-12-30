import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";

const notices = (page: Page) => page.getByRole("list", { name: "Station updates" });

for (const name of ["overview", "remote-query", "connection-lost"])
  test(`the panel owns the spacing around Station records in ${name}`, async ({ page }) => {
    await story(page, "workflows-station-records--" + name);
    await expect(
      name === "connection-lost"
        ? page.getByRole("alert").filter({ hasText: "Connection lost" })
        : page.getByText("6 results"),
    ).toBeVisible();
    const insets = await page.locator(".plate").evaluate((panel) => {
      const box = panel.getBoundingClientRect();
      const toolbar = panel.querySelector(".aq-toolbar")!.getBoundingClientRect();
      const actions = panel.querySelector(".aq-bulk > div")!.getBoundingClientRect();
      return [toolbar.top - box.top, box.bottom - actions.bottom, actions.left - box.left, box.right - toolbar.right];
    });
    for (const inset of insets) expect(inset).toBeCloseTo(insets[0]!, 0);
  });

test("Station records", async ({ page }) => {
  await story(page, "workflows-station-records--overview");
  const search = page.getByRole("searchbox", { name: "Filter rows" });
  await page.getByRole("button", { name: "Depth (cm)" }).click();
  await expect(page.getByRole("columnheader", { name: "Depth (cm)" })).toHaveAttribute("aria-sort", "ascending");
  const head = page.getByRole("checkbox", { name: "Select this page" });
  await head.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("3 selected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Select all 6 matches" }).click();
  const archive = page.getByRole("button", { name: "Archive selected" });
  await archive.focus();
  await page.keyboard.press("Enter");
  await expect(search).toBeFocused();
  await expect(notices(page).getByText("6 stations archived", { exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Success 6 stations archived" })).toHaveCount(1);
  await expect(page.getByText("There are no records to show.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear search" })).toHaveCount(0);
  // The notice stands above the table, where the focused search field is.
  expect((await notices(page).boundingBox())!.y).toBeLessThan((await search.boundingBox())!.y);
  await notices(page).getByRole("button", { name: "Undo" }).press("Enter");
  await expect(page.getByText("6 results", { exact: true })).toBeVisible();
  await expect(notices(page)).toHaveText("Nothing left to undo.");
  await expect(search).toBeFocused();
});

test("off-page selection is explicit and the table stays put", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await story(page, "workflows-station-records--overview");
  const north = page.getByRole("checkbox", { name: "Select North Jetty" });
  const top = () => north.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const before = await top();
  await north.press("Space");
  await expect(north).toBeChecked();
  expect(await top()).toBeCloseTo(before);
  await page.getByRole("searchbox").fill("Salt");
  await expect(page.getByText("1 result", { exact: true })).toBeVisible();
  await expect(page.getByText("1 off this page", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Archive selected" }).click();
  await page.getByRole("searchbox").fill("North Jetty");
  await expect(north).toBeHidden();
  await expect(page.getByText('No rows match "North Jetty"', { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).press("Enter");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("each archived batch has its own undo", async ({ page }) => {
  await story(page, "workflows-station-records--overview");
  const north = page.getByRole("checkbox", { name: "Select North Jetty" });
  const salt = page.getByRole("checkbox", { name: "Select Salt Marsh" });
  const pier = page.getByRole("checkbox", { name: "Select South Pier" });
  const archive = page.getByRole("button", { name: "Archive selected" });
  await north.press("Space");
  await archive.press("Enter");
  // One station goes by its name, so that two such batches differ.
  await expect(notices(page).getByText("North Jetty archived", { exact: true })).toBeVisible();
  await salt.press("Space");
  await pier.press("Space");
  await archive.press("Enter");
  await expect(notices(page).getByText("2 stations archived", { exact: true })).toBeVisible();
  await expect(notices(page).getByRole("listitem")).toHaveCount(2);
  // The older batch comes back while the newer one stays archived.
  await notices(page).getByRole("button", { name: "Undo" }).first().press("Enter");
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(north).toBeVisible();
  await expect(salt).toHaveCount(0);
  await expect(notices(page).getByRole("listitem")).toHaveCount(1);
  await notices(page).getByRole("button", { name: "Undo" }).press("Enter");
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(salt).toBeVisible();
  await expect(pier).toBeVisible();
});

test("a remote search shows the newest answer and can empty its source", async ({ page }) => {
  await story(page, "workflows-station-records--remote-query");
  const search = page.getByRole("searchbox", { name: "Filter rows" });
  await expect(page.getByRole("switch")).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Select North Jetty" })).toBeEnabled();
  await search.fill("s");
  await search.fill("lock");
  await expect(page.getByRole("rowheader", { name: "South Lock", exact: true })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(2);
  await search.fill("");
  await expect(page.getByText("6 results", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Select all 6 matches" }).press("Enter");
  await page.getByRole("button", { name: "Archive selected" }).press("Enter");
  await expect(notices(page).getByText("6 stations archived", { exact: true })).toBeVisible();
  await expect(page.getByText("There are no records to show.", { exact: true })).toBeVisible();
});

test("a lost connection keeps the headers and Retry brings the rows", async ({ page }) => {
  await story(page, "workflows-station-records--connection-lost");
  const alert = page.getByRole("alert").filter({ hasText: "Connection lost" });
  await expect(alert).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Station" })).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).press("Enter");
  await expect(page.getByRole("rowheader", { name: "North Jetty", exact: true })).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("remote page changes keep the pager in place with its focus", async ({ page }) => {
  await story(page, "workflows-station-records--remote-query");
  await expect(page.getByRole("checkbox", { name: "Select North Jetty" })).toBeEnabled();
  const next = page.getByRole("button", { name: "Next" });
  const top = (await next.boundingBox())!.y;
  // The page loads for a tenth of a second, which a check from outside can miss. Watch it from inside.
  const busy = await next.evaluateHandle((button) => {
    const tops: number[] = [];
    const table = button.closest(".aq-collection")!.querySelector("table")!;
    new MutationObserver(() => {
      if (table.ariaBusy === "true") tops.push(button.getBoundingClientRect().top);
    }).observe(table, { attributeFilter: ["aria-busy"] });
    return tops;
  });
  await next.press("Enter");
  await expect.poll(() => busy.evaluate((tops) => tops.length)).toBeGreaterThan(0);
  expect(new Set(await busy.jsonValue())).toEqual(new Set([top]));
  await expect(page.getByRole("checkbox", { name: "Select South Lock" })).toBeEnabled();
  await expect(page.getByText("Page 2 of 2", { exact: true })).toBeVisible();
  expect((await next.boundingBox())!.y).toBe(top);
  const previous = page.getByRole("button", { name: "Previous" });
  await previous.press("Enter");
  await expect(page.getByRole("checkbox", { name: "Select North Jetty" })).toBeEnabled();
  await expect(page.getByText("Page 1 of 2", { exact: true })).toBeVisible();
  await expect(previous).toBeFocused();
});

test("the selection actions stay in view above many rows without catching a second tap", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await story(page, "components-data-display-datatable--many-records");
  const first = page.getByRole("checkbox", { name: "Select Visit 1", exact: true });
  await first.click();
  const clear = page.getByRole("button", { name: "Clear selection" });
  await expect(clear).toBeInViewport({ ratio: 1 });
  const { x, y, width, height } = (await clear.boundingBox())!;
  const point = [x + width / 2, y + height / 2] as const;
  // Put a row checkbox under the button.
  const under = page.getByRole("checkbox", { name: "Select Visit 12", exact: true });
  const row = (await under.boundingBox())!;
  await page.evaluate((distance) => window.scrollBy(0, distance), row.y + row.height / 2 - point[1]);
  await page.mouse.dblclick(row.x + row.width / 2, point[1]);
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
});

test("the external result of DataTable answers each search and sort", async ({ page }) => {
  await story(page, "components-data-display-datatable--external-result");
  const rows = page.locator("#storybook-root tbody tr");
  await expect(rows).toContainText(["North Jetty", "East Pier", "South Pier"]);
  const search = page.getByRole("searchbox");
  await search.fill("South");
  await expect(rows).toContainText(["South Pier"]);
  await expect(page.getByText("1 result", { exact: true })).toBeVisible();
  await search.fill("");
  await page.getByRole("button", { name: "Depth" }).press("Enter");
  await expect(rows).toContainText(["9", "12", "16"]);
  await page.getByRole("button", { name: "Select all 4 matches" }).click();
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await expect(rows).toContainText(["28"]);
  await expect(page.getByRole("checkbox", { name: "Select South Pier" })).toBeChecked();
});

test("the external result of DataTable offers no control that its request overrides", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The list of controls does not depend on the engine.");
  await page.goto("/?path=/story/components-data-display-datatable--external-result");
  await page.getByRole("tab", { name: /Controls/ }).click();
  const row = (name: string) => page.getByRole("row").filter({ has: page.getByText(name, { exact: true }) });
  const editor = (name: string) => row(name).getByRole("cell").last().locator("button, input, select, textarea");
  await expect(editor("pageSize")).not.toHaveCount(0);
  for (const name of ["pending", "columns", "rows", "result"]) {
    await expect(row(name)).toBeVisible();
    await expect(editor(name), name).toHaveCount(0);
  }
});

test("the page of DataTable leads to a complete remote query", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-data-display-datatable--docs");
  const link = page.getByRole("link", { name: "See it in Station records from a server" });
  const id = "workflows-station-records--remote-query";
  await expect(link).toHaveAttribute("href", new RegExp("path=/story/" + id));
  await story(page, id);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Station records from a server");
});
