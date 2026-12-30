import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

import * as chat from "../packages/react/dist/chat/index.js";
import * as code from "../packages/react/dist/code/index.js";
import * as data from "../packages/react/dist/data/index.js";
import * as editorial from "../packages/react/dist/editorial/index.js";
import * as feedback from "../packages/react/dist/feedback/index.js";
import * as forms from "../packages/react/dist/forms/index.js";
import * as ui from "../packages/react/dist/index.js";
import * as motion from "../packages/react/dist/motion/index.js";
import * as ssr from "../packages/react/dist/ssr.js";
import * as workspace from "../packages/react/dist/workspace/index.js";
import * as tokens from "../packages/tokens/dist/index.js";

test("public names and CSS paths change deliberately", () => {
  const packages = ["react", "tokens", "fonts", "prose"];
  const paths = Object.fromEntries(
    packages.map((name) => {
      const manifest = JSON.parse(readFileSync(`packages/${name}/package.json`, "utf8"));
      expect(manifest.sideEffects).toEqual(["**/*.css"]);
      return [name, Object.keys(manifest.exports).toSorted()];
    }),
  );
  expect({
    paths,
    features: Object.fromEntries(
      Object.entries({ chat, code, data, editorial, feedback, forms, motion, workspace }).map(([feature, api]) => [
        feature,
        Object.keys(api).toSorted(),
      ]),
    ),
    react: Object.keys(ui).toSorted(),
    ssr: Object.keys(ssr).toSorted(),
    tokens: Object.keys(tokens).toSorted(),
  }).toMatchSnapshot();
});
test("server entry is independent of client modules", () => {
  expect(readFileSync("packages/react/dist/index.js", "utf8").startsWith('"use client"')).toBe(true);
  expect(readFileSync("packages/react/dist/ssr.js", "utf8")).not.toContain('"use client"');
  for (const props of [{ defaultAppearance: "dark" }, { appearance: "dark" }] as const) {
    expect(ssr.getDocumentProps({ direction: "rtl", ...props })).toMatchObject({
      dir: "rtl",
      "data-mantine-color-scheme": "dark",
    });
  }
});
test("compound and flat component exports share identity", () => {
  expect(ui.Tabs.List).toBe(ui.TabsList);
  expect(ui.Table.Td).toBe(ui.TableTd);
  expect(ui.Menu.Item).toBe(ui.MenuItem);
  expect(ui.Modal.Title).toBe(ui.ModalTitle);
  expect(ui.Checkbox.Group).toBe(ui.CheckboxGroup);
});
