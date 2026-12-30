import { type Accent, accents, type ColorRole, semanticColors } from "@aquarelle-ui/tokens";
import type { ReactNode } from "react";
import { expect, test } from "vitest";

import {
  Avatar,
  Badge,
  Box,
  Checkbox,
  Chip,
  Indicator,
  Loader,
  Menu,
  Progress,
  Radio,
  RangeSlider,
  RingProgress,
  Slider,
  Stepper,
  Switch,
  Text,
  Timeline,
} from "../src/index.js";
import { grounds, lines, words } from "../src/theme/names.js";
import type { Tone } from "../src/theme/tones.js";
import { contrast, failures, one, paint, pairs, schemes, token, tones } from "./contrast.js";
import { instant, render } from "./render.js";

type Name = Tone | Accent;
const names: Name[] = [...tones, ...accents];
const isTone = (name: Name): name is Tone => tones.some((tone) => tone === name);
/** A role that a name has on its own page, whatever the accent of the provider is. */
const role = (name: Name, scheme: (typeof schemes)[number], accent: ColorRole) =>
  isTone(name) ? token(`--aq-${name}`) : paint(semanticColors(name, scheme)[accent]);

interface Sample {
  show: (color: Name) => ReactNode;
  /** Where the color itself appears, and in which property. */
  fill: [selector: string, property: string, box?: string];
  /** What stands on it, with the contrast that it needs. */
  ink?: [selector: string, property: string, minimum: number];
}
const samples: Record<string, Sample> = {
  Checkbox: {
    show: (color) => <Checkbox aria-label="Tide" defaultChecked color={color} />,
    fill: [".aq-choice", "background-color"],
    ink: [".aq-choice-icon", "color", 3],
  },
  "Checkbox.Indicator": {
    show: (color) => <Checkbox.Indicator checked color={color} />,
    fill: [".aq-choice-indicator", "background-color"],
    ink: ["svg", "color", 3],
  },
  Radio: {
    show: (color) => <Radio aria-label="Coast" defaultChecked color={color} />,
    fill: [".aq-choice", "background-color"],
    ink: [".aq-choice-icon", "color", 3],
  },
  "Radio.Indicator": {
    show: (color) => <Radio.Indicator checked color={color} />,
    fill: [".aq-choice-indicator", "background-color"],
    ink: ["svg", "color", 3],
  },
  Switch: {
    show: (color) => <Switch aria-label="Alerts" onLabel="On" defaultChecked color={color} />,
    fill: [".aq-switch-track", "background-color"],
    ink: [".aq-switch-thumb", "background-color", 3],
  },
  Chip: {
    show: (color) => (
      <Chip defaultChecked color={color}>
        Sand
      </Chip>
    ),
    fill: [".aq-chip", "background-color"],
    ink: [".aq-chip", "color", 4.5],
  },
  Slider: {
    show: (color) => <Slider thumbLabel="Depth" defaultValue={40} color={color} />,
    fill: [".aq-slider-bar", "background-color"],
  },
  RangeSlider: {
    show: (color) => <RangeSlider thumbFromLabel="From" thumbToLabel="To" color={color} />,
    fill: [".aq-slider-bar", "background-color"],
  },
  Progress: {
    show: (color) => <Progress aria-label="Import" value={60} color={color} />,
    fill: [".aq-meter > *", "background-color"],
  },
  "Progress.Section": {
    show: (color) => (
      <Progress.Root size={32}>
        <Progress.Section value={60} color={color}>
          <Progress.Label>60%</Progress.Label>
        </Progress.Section>
      </Progress.Root>
    ),
    fill: [".aq-meter > *", "background-color"],
    ink: [".mantine-Progress-label", "color", 4.5],
  },
  RingProgress: {
    show: (color) => <RingProgress sections={[{ value: 60, color }]} />,
    fill: ["circle + circle", "stroke"],
  },
  Loader: { show: (color) => <Loader color={color} />, fill: [".mantine-Loader-root", "border-top-color", "::after"] },
  Indicator: {
    show: (color) => (
      <Indicator label="3" size={22} color={color}>
        Notes
      </Indicator>
    ),
    fill: [".aq-indicator", "background-color"],
    ink: [".aq-indicator", "color", 4.5],
  },
  Timeline: {
    show: (color) => (
      <Timeline active={0} color={color}>
        <Timeline.Item title="Measured" bullet="1" />
      </Timeline>
    ),
    fill: [".aq-bullet", "background-color"],
    ink: [".aq-bullet", "color", 4.5],
  },
  "Timeline.Item": {
    show: (color) => (
      <Timeline active={0}>
        <Timeline.Item title="Measured" bullet="1" color={color} />
      </Timeline>
    ),
    fill: [".aq-bullet", "background-color"],
    ink: [".aq-bullet", "color", 4.5],
  },
  Stepper: {
    show: (color) => (
      <Stepper active={1} color={color}>
        <Stepper.Step label="Collect" />
      </Stepper>
    ),
    fill: [".aq-step-icon", "background-color"],
    ink: [".aq-step-icon svg", "color", 3],
  },
  "Stepper.Step": {
    show: (color) => (
      <Stepper active={1}>
        <Stepper.Step label="Collect" color={color} />
      </Stepper>
    ),
    fill: [".aq-step-icon", "background-color"],
    ink: [".aq-step-icon svg", "color", 3],
  },
};

for (const appearance of schemes) {
  test.for(Object.entries(samples))(
    `$0 shows every tone and accent in ${appearance}`,
    async ([, { show, fill, ink }]) => {
      // Rose is the accent, so that a name which falls back to the accent cannot pass for Aqua.
      const options = { appearance, accent: "rose" } as const;
      await render(
        names.map((name) => (
          <div key={name} data-name={name} style={{ padding: 12 }}>
            {show(name)}
          </div>
        )),
        options,
      );
      const read = (name: Name, [selector, property, box]: [string, string, (string | number)?]) => {
        const element = part(`[data-name="${name}"] ${selector}`);
        return getComputedStyle(element, typeof box === "string" ? box : undefined).getPropertyValue(property);
      };
      for (const name of names) {
        const color = role(name, appearance, "accent-fill");
        expect.soft(read(name, fill), name).toBe(color);
        if (ink) expect.soft(contrast(read(name, ink), color), `ink on ${name}`).toBeGreaterThanOrEqual(ink[2]);
      }
    },
  );

  test(`${appearance} badges and avatars keep readable words in every tone and accent`, async () => {
    await render(
      pairs(names).map(({ name, ...props }) => (
        <div key={name}>
          <Badge {...props} className="badge" data-case={name}>
            Reef
          </Badge>
          <Avatar {...props}>
            <span className="initials" data-case={name}>
              NW
            </span>
          </Avatar>
        </div>
      )),
      { appearance },
    );
    expect.soft(failures(".badge")).toEqual([]);
    expect.soft(failures(".initials")).toEqual([]);
  });

  test(`${appearance} an accent on a badge looks like the accent of a page`, async () => {
    const variants = ["filled", "light", "outline"] as const;
    const row = (color?: Accent) =>
      variants.map((variant) => (
        <Badge key={variant} variant={variant} {...(color && { color })} data-testid={`${color}-${variant}`}>
          Reef
        </Badge>
      ));
    const look = (id: string) => {
      const { color, backgroundColor, borderTopColor } = getComputedStyle(one(id));
      return [color, backgroundColor, borderTopColor];
    };
    const { rerender } = await render(null);
    for (const accent of accents) {
      await rerender([row(), row(accent)], { appearance, accent });
      for (const variant of variants)
        expect.soft(look(`${accent}-${variant}`), `${accent} ${variant}`).toEqual(look(`undefined-${variant}`));
    }
  });

  test(`${appearance} the current step takes the color of its stepper or its own`, async () => {
    const step = (color?: Name) => <Stepper.Step label="Review" {...(color && { color })} />;
    await render(
      <>
        <Stepper active={0} data-testid="plain">
          {step()}
        </Stepper>
        {names.map((name) => (
          <div key={name}>
            <Stepper active={0} color={name} data-testid={`${name}-stepper`}>
              {step()}
            </Stepper>
            <Stepper active={0} data-testid={`${name}-step`}>
              {step(name)}
            </Stepper>
          </div>
        ))}
      </>,
      { appearance, accent: "rose" },
    );
    const look = (id: string) => {
      const { backgroundColor, color } = getComputedStyle(one(id).querySelector(".aq-step-icon")!);
      return { backgroundColor, color };
    };
    const plain = look("plain");
    expect(plain.backgroundColor).toBe(token("--aq-accent-subtle"));
    for (const name of names) {
      const found = look(`${name}-stepper`);
      expect.soft(look(`${name}-step`), name).toEqual(found);
      expect.soft(found.backgroundColor, name).not.toBe(plain.backgroundColor);
      expect.soft(contrast(found.color, paint(found.backgroundColor)), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  test(`${appearance} an avatar without a color or a name to choose one by stays readable`, async () => {
    const variants = ["filled", "light", "outline", "default", "white", "transparent"] as const;
    await render(
      variants.map((variant) => (
        <div key={variant}>
          <Avatar variant={variant}>
            <span className="initials" data-case={variant}>
              NW
            </span>
          </Avatar>
          <Avatar variant={variant} color="initials">
            <span className="initials" data-case={`${variant} without a name`}>
              NW
            </span>
          </Avatar>
        </div>
      )),
      { appearance },
    );
    expect(failures(".initials")).toEqual([]);
    const unnamed = document.querySelector('[data-case="filled without a name"]')!.parentElement!;
    expect(getComputedStyle(unnamed).backgroundColor).toBe(token("--aq-neutral"));
  });

  test(`${appearance} style props take the names of roles, tones and accents`, async () => {
    const colors = [...words, ...accents];
    await render(
      <>
        {colors.map((name) => (
          <Text key={name} c={name} data-testid={`c-${name}`}>
            Low tide
          </Text>
        ))}
        {grounds.map((name) => (
          <Box key={name} bg={name} data-testid={`bg-${name}`} />
        ))}
        {lines.map((name) => (
          <Box key={name} bd={`1px solid ${name}`} data-testid={`bd-${name}`} />
        ))}
      </>,
      { appearance },
    );
    const color = (id: string, property: "color" | "backgroundColor" | "borderTopColor") =>
      getComputedStyle(one(id))[property];
    for (const name of words) expect.soft(color(`c-${name}`, "color"), name).toBe(token(`--aq-${name}`));
    for (const name of accents)
      expect.soft(color(`c-${name}`, "color"), name).toBe(paint(semanticColors(name, appearance).accent));
    for (const name of grounds) expect.soft(color(`bg-${name}`, "backgroundColor"), name).toBe(token(`--aq-${name}`));
    for (const name of lines) expect.soft(color(`bd-${name}`, "borderTopColor"), name).toBe(token(`--aq-${name}`));
  });
}

test("initials pick one of the accents, and the same one for the same name", async () => {
  const people = ["Mara Lind", "Ines Moreau", "Tom Okafor", "Ada Quist"];
  await render(
    people.flatMap((name) =>
      [1, 2].map((turn) => <Avatar key={name + turn} name={name} color="initials" data-testid={`${name}-${turn}`} />),
    ),
    { appearance: "light" },
  );
  const fill = (id: string) => getComputedStyle(one(id).firstElementChild!).backgroundColor;
  const known = accents.map((accent) => paint(semanticColors(accent, "light")["accent-subtle"]));
  for (const name of people) {
    expect(known).toContain(fill(`${name}-1`));
    expect(fill(`${name}-1`)).toBe(fill(`${name}-2`));
  }
  expect(new Set(people.map((name) => fill(`${name}-1`))).size).toBeGreaterThan(1);
});

test("the color of a switch stays out of its label", async () => {
  await render(<Switch defaultChecked color="danger" label={<Badge data-testid="badge">New</Badge>} />, {
    appearance: "dark",
  });
  expect(getComputedStyle(one("badge")).color).toBe(token("--aq-on-accent"));
});

test("a menu item inside a submenu takes a tone", async () => {
  await render(
    <Menu defaultOpened {...instant}>
      <Menu.Target>
        <button type="button">Actions</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Sub>
          <Menu.Sub.Target>
            <Menu.Sub.Item color="danger" data-testid="item">
              Delete
            </Menu.Sub.Item>
          </Menu.Sub.Target>
        </Menu.Sub>
      </Menu.Dropdown>
    </Menu>,
  );
  await expect.poll(() => one("item")).not.toBeNull();
  expect(getComputedStyle(one("item")).color).toBe(token("--aq-danger"));
});

test("the names add one variable for each use, and none of Mantine's steps", async () => {
  await render(null);
  const style = document.querySelector("style[data-mantine-styles]:not([media])")!.textContent;
  expect(style).not.toContain("undefined");
  expect(Array.from(style.matchAll(/--mantine-color-rose-([\w-]+):/g), ([, step]) => step).toSorted()).toEqual([
    "6",
    "filled",
    "outline",
    "text",
  ]);
});

/** The first match, which has to exist. */
function part(selector: string) {
  const element = document.querySelector(selector);
  expect(element, selector).not.toBeNull();
  return element!;
}
