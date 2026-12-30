import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { Chip, Fieldset } from "../src/index.js";
import { one, schemes } from "./contrast.js";
import { render } from "./render.js";

const look = (id: string) => {
  const label = one(id).querySelector(".aq-chip")!;
  const { color, backgroundColor, boxShadow, borderTopColor, cursor } = getComputedStyle(label);
  const icon = label.querySelector("svg");
  return { color, backgroundColor, boxShadow, borderTopColor, cursor, icon: icon && getComputedStyle(icon).color };
};

for (const appearance of schemes)
  test(`a chip in a disabled fieldset looks disabled in ${appearance}, also under the pointer`, async () => {
    const chips = (prefix: string, disabled = false) =>
      [false, true].flatMap((checked) =>
        (["filled", "light", "outline"] as const).map((variant) => (
          <Chip
            key={variant + checked}
            {...{ variant, checked, disabled }}
            readOnly
            wrapperProps={{ "data-testid": `${prefix} ${variant} ${checked}` }}
          >
            Sand
          </Chip>
        )),
      );
    await render(
      <>
        {chips("own", true)}
        <Fieldset disabled legend="Habitat">
          {chips("set")}
        </Fieldset>
      </>,
      { appearance },
    );
    for (const variant of ["filled", "light", "outline"])
      for (const checked of [false, true]) {
        const name = `${variant} ${checked}`;
        expect.soft(look("set " + name), name).toEqual(look("own " + name));
        await userEvent.hover(one("set " + name).querySelector(".aq-chip")!);
        expect.soft(look("set " + name), name + " hovered").toEqual(look("own " + name));
      }
  });

for (const appearance of schemes)
  test(`a chip that switches a disabled fieldset on looks enabled in ${appearance}, also under the pointer`, async () => {
    // HTML keeps the controls in the first legend enabled.
    const chips = (prefix: string) =>
      [false, true].map((checked) => (
        <Chip key={`${checked}`} checked={checked} readOnly wrapperProps={{ "data-testid": `${prefix} ${checked}` }}>
          Record tides
        </Chip>
      ));
    await render(
      <>
        {chips("own")}
        <Fieldset disabled legend={chips("legend")}>
          Tide pools
        </Fieldset>
      </>,
      { appearance },
    );
    for (const checked of [false, true]) {
      const [own, legend] = [`own ${checked}`, `legend ${checked}`];
      expect(one(legend).querySelector("input")!.matches(":enabled")).toBe(true);
      expect.soft(look(legend), legend).toEqual(look(own));
      await userEvent.hover(one(own).querySelector(".aq-chip")!);
      const hovered = look(own);
      await userEvent.hover(one(legend).querySelector(".aq-chip")!);
      expect.soft(look(legend), legend + " hovered").toEqual(hovered);
    }
  });
