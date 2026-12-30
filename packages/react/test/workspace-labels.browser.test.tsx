import { expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/workspace/styles.css";
import { AppShell, CommandPalette, SplitView } from "../src/workspace/index.js";
import { render } from "./render.js";

const german = {
  appShell: { navigation: "Bereiche", skip: "Zum Inhalt" },
  commandPalette: { title: "Befehle", search: "Befehl suchen", noMatches: "Kein Treffer" },
  splitView: { value: (percent: number) => percent + " von 100" },
};

test("provider labels name the navigation of a shell and one shell can replace them", async () => {
  await page.viewport(1000, 800);
  const shell = (labels = {}) => (
    <AppShell sidebar="Map" labels={labels}>
      Readings
    </AppShell>
  );
  const { rerender } = await render(shell(), { labels: german });
  await expect.element(page.getByRole("navigation", { name: "Bereiche" })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Zum Inhalt" })).toBeInTheDocument();
  await rerender(shell({ navigation: "Stationen" }));
  await expect.element(page.getByRole("navigation", { name: "Stationen" })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Zum Inhalt" })).toBeInTheDocument();
  await page.viewport(390, 800);
  await expect.element(page.getByRole("button", { name: "Stationen" })).toBeVisible();
});

test("provider labels reach the palette and its title can say more", async () => {
  const palette = (props = {}) => <CommandPalette defaultOpened defaultQuery="x" commands={[]} {...props} />;
  const { rerender } = await render(palette(), { labels: german });
  await expect.element(page.getByRole("dialog", { name: "Befehle" })).toBeVisible();
  await expect.element(page.getByRole("combobox", { name: "Befehl suchen" })).toBeVisible();
  await expect.element(page.getByText("Kein Treffer")).toBeVisible();
  await rerender(palette({ title: "Stationsbefehle", labels: { noMatches: "Nichts gefunden" } }));
  await expect.element(page.getByRole("dialog", { name: "Stationsbefehle" })).toBeVisible();
  await expect.element(page.getByText("Nichts gefunden")).toBeVisible();
});

test("the size of a split is read in the language of the provider", async () => {
  await page.viewport(1000, 800);
  const split = (
    <SplitView label="List width" primary="Stations" defaultSize={42.4}>
      Readings
    </SplitView>
  );
  const divider = page.getByRole("separator");
  const { rerender } = await render(split);
  await expect.element(divider).toHaveAttribute("aria-valuetext", "42%");
  await rerender(split, { locale: "de" });
  // German puts a space that does not break before the sign.
  await expect.element(divider).toHaveAttribute("aria-valuetext", "42\u00a0%");
  await rerender(split, { labels: german });
  await expect.element(divider).toHaveAttribute("aria-valuetext", "42 von 100");
});
