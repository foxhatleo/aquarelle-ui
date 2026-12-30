import "../src/editorial/styles.css";
import "../../prose/src/styles.css";
import { expect, test } from "vitest";

import { Callout } from "../src/editorial/index.js";
import { token } from "./contrast.js";
import { render } from "./render.js";

const text = "Rinse the probe in clean water.";
const bodies = {
  text,
  "a paragraph": <p>{text}</p>,
  "a list": (
    <ul style={{ paddingBlock: 0 }}>
      <li>{text}</li>
    </ul>
  ),
};

for (const place of ["", "aq-prose"])
  test(`a callout has the same space around any text ${place ? "inside" : "outside"} an article`, async () => {
    const { container } = await render(
      <div className={place} style={{ width: 400 }}>
        {Object.entries(bodies).map(([name, body]) => (
          <Callout title="Before sampling" key={name}>
            {body}
          </Callout>
        ))}
        <Callout title="Before sampling">
          <p>{text}</p>
          <p>{text}</p>
        </Callout>
      </div>,
    );
    const callouts = Array.from(container.querySelectorAll<HTMLElement>(".aq-callout"));
    const spaces = callouts.slice(0, 3).map((callout) => {
      // Firefox can give a list marker a taller line than the text. Measure outside the line box.
      const body = callout.lastElementChild!.getBoundingClientRect();
      const title = callout.firstElementChild!.getBoundingClientRect();
      const box = callout.getBoundingClientRect();
      return [body.top - title.bottom, box.bottom - body.bottom].map(Math.round);
    });
    expect(spaces[1]).toEqual(spaces[0]);
    expect(spaces[2]).toEqual(spaces[0]);
    // Paragraphs still have space between them, one line of their own size outside an article.
    const [first, second] = Array.from(callouts[3]!.querySelectorAll("p"), (p) => p.getBoundingClientRect());
    expect(Math.round(second!.top - first!.bottom)).toBe(place ? 16 : 14);
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`the bar of a callout is straight and has the color of its tone in ${direction}`, async () => {
    const tones = { info: "accent", success: "success", warning: "warning", danger: "danger", neutral: "neutral" };
    const { container } = await render(
      (Object.keys(tones) as (keyof typeof tones)[]).map((tone) => (
        <Callout title={tone} tone={tone} key={tone}>
          {text}
        </Callout>
      )),
      { direction },
    );
    const [start, end] = direction === "ltr" ? (["Left", "Right"] as const) : (["Right", "Left"] as const);
    for (const [index, callout] of Array.from(container.querySelectorAll(".aq-callout")).entries()) {
      const [tone, role] = Object.entries(tones)[index]!;
      const style = getComputedStyle(callout);
      expect.soft(style[`border${start}Width`], tone).toBe("3px");
      expect.soft(style[`border${start}Color`], tone).toBe(token(`--aq-${role}`));
      expect
        .soft([style[`borderTop${start}Radius`], style[`borderBottom${start}Radius`]], tone)
        .toEqual(["0px", "0px"]);
      expect.soft([style[`borderTop${end}Radius`], style[`borderBottom${end}Radius`]], tone).toEqual(["8px", "8px"]);
      expect
        .soft([style.borderTopWidth, style.borderBottomWidth, style[`border${end}Width`]])
        .toEqual(Array(3).fill("0px"));
    }
  });
