import assert from "node:assert/strict";
import { createRequire } from "node:module";

const library = createRequire(new URL("../../packages/react/package.json", import.meta.url));
const { DEFAULT_THEME } = library("@mantine/core");
const stock = Object.fromEntries(
  ["gray", "dark"].flatMap((name) =>
    DEFAULT_THEME.colors[name].map((hex, step) => {
      const channels = hex.match(/[a-f\d]{2}/gi).map((part) => parseInt(part, 16));
      return [`rgb(${channels.join(", ")})`, `${name}-${step}`];
    }),
  ),
);

/** Fail when a story paints one of Mantine's own neutrals instead of a value from the tokens package. */
export async function auditNeutrals(page, id) {
  const found = await page.evaluate((names) => {
    const properties = ["color", "background-color", "fill", "stroke"].concat(
      ["top", "right", "bottom", "left"].map((side) => `border-${side}-color`),
    );
    const matches = new Set();
    for (const element of document.body.querySelectorAll("*")) {
      // Skip Storybook's closed error page and the hidden copies that measure a growing text field.
      if (!element.checkVisibility({ visibilityProperty: true })) continue;
      for (const part of ["", "::before", "::after"]) {
        const style = getComputedStyle(element, part || null);
        if (part && style.content === "none") continue;
        for (const property of properties) {
          const name = names[style.getPropertyValue(property)];
          const side = property.startsWith("border") && property.replace("color", "width");
          if (!name || (side && style.getPropertyValue(side) === "0px")) continue;
          const label = element.className.baseVal ?? element.className;
          matches.add(`${element.localName}.${label.split(" ").slice(0, 3).join(".")}${part} ${property} is ${name}`);
        }
      }
    }
    return [...matches].slice(0, 6);
  }, stock);
  assert.deepEqual(found, [], id + " uses Mantine's own neutrals");
}
