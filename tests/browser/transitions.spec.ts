import { expect, test } from "@playwright/test";

import { story } from "./story.js";
test("Transitions", async ({ page }) => {
  await story(page, "workflows-transitions--overview");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const panel = page.locator(".plate .aq-reveal");
  await expect(page.getByRole("switch")).toBeEnabled();
  await page.getByRole("switch").press("Space");
  // The entries lose their animation once the last one has arrived, so note it when it starts.
  await panel.evaluate((el) =>
    el.addEventListener("animationstart", ({ target }) => {
      if (target instanceof Element && target.matches("li:nth-child(3)"))
        el.setAttribute("data-arrived", el.getAttribute("data-effect") + " " + getComputedStyle(target).animationDelay);
    }),
  );
  for (const effect of ["expand", "slide", "scale", "fade", "instant"]) {
    await page.getByRole("button", { name: effect, exact: true }).click();
    const toggle = page.getByRole("button", { name: "Eight sources" });
    await toggle.click();
    await expect(panel).toHaveAttribute("data-effect", effect);
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("listitem")).toHaveCount(8);
    if (effect === "instant") {
      await expect(panel).toHaveCSS("transition-duration", "0s");
      await expect(page.getByRole("switch")).toBeDisabled();
    } else {
      await expect(panel).toHaveAttribute("data-arrived", effect + " 0.05s");
      await expect(panel).not.toHaveAttribute("data-stagger");
    }
    await toggle.press("Enter");
    await expect(panel).toHaveAttribute("inert", "");
  }
  await page.getByRole("button", { name: "expand", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("switch")).toBeDisabled();
  await expect(panel).toHaveCSS("transition-duration", "0s");
});
