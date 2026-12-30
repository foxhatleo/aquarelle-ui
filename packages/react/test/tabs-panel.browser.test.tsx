import { expect, test } from "vitest";

import { CodeTabs } from "../src/code/index.js";
import { Tabs, type TabsProps } from "../src/index.js";
import { render } from "./render.js";

const tabs = (name: string, props: Partial<TabsProps>, inset?: number) => (
  <Tabs defaultValue="notes" className={name} {...props}>
    <Tabs.List>
      <Tabs.Tab value="notes">Notes</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="notes" {...(inset !== undefined && { pt: inset })}>
      12 observations
    </Tabs.Panel>
  </Tabs>
);
/** Above, after, below and before the content. */
const insets = (name: string) => {
  const style = getComputedStyle(document.querySelector(`.${name} > [role=tabpanel]`)!);
  return [style.paddingBlockStart, style.paddingInlineEnd, style.paddingBlockEnd, style.paddingInlineStart].map(
    parseFloat,
  );
};

for (const direction of ["ltr", "rtl"] as const)
  test(`a tab panel keeps clear of its tabs on every side in ${direction}`, async () => {
    await render(
      <div dir={direction}>
        {tabs("below", {})}
        {tabs("above", { inverted: true })}
        {tabs("beside", { orientation: "vertical" })}
        {tabs("own", {}, 0)}
        <CodeTabs label="Files" className="code" files={[{ filename: "tide.ts", source: "tide()" }]} />
      </div>,
    );
    expect(insets("below")).toEqual([16, 0, 0, 0]);
    expect(insets("above")).toEqual([0, 0, 16, 0]);
    expect(insets("beside")).toEqual([0, 0, 0, 16]);
    expect(insets("own")).toEqual([0, 0, 0, 0]);
    expect(insets("code")).toEqual([8, 0, 0, 0]);
  });
