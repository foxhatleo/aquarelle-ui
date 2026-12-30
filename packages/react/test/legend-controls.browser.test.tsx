import { expect, onTestFinished, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

import { Checkbox, Fieldset, Radio, SegmentedControl, Slider, Switch } from "../src/index.js";
import { one, schemes } from "./contrast.js";
import { render, still } from "./render.js";

const read = (element: Element, pseudo?: string) => {
  const { display, color, backgroundColor, borderTopColor, cursor, outlineStyle, outlineColor, outlineOffset } =
    getComputedStyle(element, pseudo);
  const outline = outlineStyle === "none" ? "none" : `${outlineColor} ${outlineOffset}`;
  return { display, color, backgroundColor, borderTopColor, cursor, outline };
};
/** The styles of every part, named by its class. */
const look = (id: string, ...parts: string[]) =>
  Object.fromEntries(
    parts.flatMap((part) => {
      const [selector, pseudo] = part.split("::");
      const found = Array.from(one(id).querySelectorAll(selector!));
      expect(found.length, part).toBeGreaterThan(0);
      return found.map((element, i) => [`${part} ${i}`, read(element, pseudo && `::${pseudo}`)]);
    }),
  );
const segmented = (id: string, props?: { disabled?: boolean; readOnly?: boolean }) => (
  <SegmentedControl aria-label={id} data={["Map", "List"]} data-testid={id} {...still} {...props} />
);
const segments = (id: string) => look(id, ".aq-segment-label", ".aq-segment-mark", ".aq-segment-label::before");
const hovered = async (id: string, index: number) => {
  await userEvent.hover(one(id).querySelectorAll(".aq-segment-label")[index]!);
  return segments(id);
};
const slider = (id: string) =>
  look(id, ".aq-slider-rail", ".aq-slider-track::before", ".aq-slider-bar", ".aq-slider-thumb", ".aq-slider-mark");
const marks = [{ value: 10 }, { value: 60 }];

// HTML keeps the controls in the first legend of a disabled fieldset enabled.
for (const appearance of schemes) {
  test(`a segmented control in the legend of a disabled fieldset looks enabled in ${appearance}`, async () => {
    await render(
      <>
        {segmented("own")}
        <Fieldset disabled legend={segmented("legend")}>
          {segmented("set")}
        </Fieldset>
        {segmented("off", { disabled: true })}
      </>,
      { appearance },
    );
    expect(one("legend").querySelector("input")!.matches(":enabled")).toBe(true);
    await expect.poll(() => one("off").querySelector(".aq-segment-mark")).not.toBeNull();
    expect.soft(segments("legend")).toEqual(segments("own"));
    // Mantine still names an option of the fieldset as active, so only its mark compares.
    expect.soft(look("set", ".aq-segment-mark")).toEqual(look("off", ".aq-segment-mark"));
    expect.soft(await hovered("legend", 1), "hovered").toEqual(await hovered("own", 1));
  });

  test(`a read-only segmented control in such a legend looks like one outside in ${appearance}`, async () => {
    await render(
      <>
        {segmented("own", { readOnly: true })}
        <Fieldset disabled legend={segmented("legend", { readOnly: true })} />
      </>,
      { appearance },
    );
    await expect.poll(() => one("legend").querySelector(".aq-segment-mark")).not.toBeNull();
    expect(segments("legend")).toEqual(segments("own"));
  });

  test(`a slider in the legend of a disabled fieldset looks enabled in ${appearance}`, async () => {
    for (const inverted of [false, true]) {
      const control = (id: string, disabled = false) => (
        <Slider thumbLabel={id} defaultValue={20} data-testid={id} {...{ marks, inverted, disabled }} />
      );
      const { unmount } = await render(
        <>
          {control("own")}
          <Fieldset disabled legend={control("legend")}>
            {control("set")}
          </Fieldset>
          {control("off", true)}
        </>,
        { appearance },
      );
      expect.soft(slider("legend"), `inverted: ${inverted}`).toEqual(slider("own"));
      expect.soft(look("set", ".aq-slider-thumb"), "in the set").toEqual(look("off", ".aq-slider-thumb"));
      await unmount();
    }
  });
}

for (const appearance of schemes) {
  for (const [name, Choice] of Object.entries({ Checkbox, Radio, Switch })) {
    test(`the words of a ${name} in such a legend look enabled in ${appearance}`, async () => {
      const choice = (id: string, disabled = false) => <Choice label={id} data-testid={id} disabled={disabled} />;
      const words = (id: string) => {
        const text = one(id).closest(".aq-choice-row")!.querySelector(".aq-choice-text > :first-child")!;
        const { color, cursor } = getComputedStyle(text);
        return { color, cursor };
      };
      await render(
        <>
          {choice("own")}
          <Fieldset disabled legend={<>{[choice("legend"), choice("off in legend", true)]}</>}>
            {choice("set")}
            <Fieldset legend={choice("nested")} />
          </Fieldset>
          {choice("off", true)}
        </>,
        { appearance },
      );
      expect(one("legend").matches(":enabled")).toBe(true);
      expect(words("own")).not.toEqual(words("off"));
      expect.soft(words("legend")).toEqual(words("own"));
      for (const id of ["off in legend", "set", "nested"]) expect.soft(words(id), id).toEqual(words("off"));
    });
  }
}

for (const appearance of schemes) {
  test.skipIf(server.browser === "webkit")(
    `the chosen segment in such a legend keeps the system's colors in ${appearance}`,
    async () => {
      await render(
        <>
          {segmented("own")}
          <Fieldset disabled legend={segmented("legend")} />
        </>,
        { appearance },
      );
      onTestFinished(() => commands.forcedColors("none"));
      await commands.forcedColors("active");
      expect.soft(segments("legend")).toEqual(segments("own"));
      expect.soft(await hovered("legend", 0), "hovered").toEqual(await hovered("own", 0));
    },
  );
}

test.skipIf(server.browser === "webkit")("a slider in such a legend keeps the system's colors", async () => {
  const controls = [false, true].map((inverted) => (id: string) => (
    <Slider key={id} thumbLabel={id} defaultValue={20} inverted={inverted} data-testid={`${id} ${inverted}`} />
  ));
  await render(
    <>
      {controls.map((control) => control("own"))}
      <Fieldset disabled legend={controls.map((control) => control("legend"))}>
        Tide pools
      </Fieldset>
    </>,
  );
  onTestFinished(() => commands.forcedColors("none"));
  await commands.forcedColors("active");
  for (const inverted of [false, true]) {
    const parts = (id: string) => look(`${id} ${inverted}`, ".aq-slider-track::before", ".aq-slider-bar");
    expect.soft(parts("legend"), `inverted: ${inverted}`).toEqual(parts("own"));
  }
});
