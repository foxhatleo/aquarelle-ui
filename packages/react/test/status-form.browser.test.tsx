import "../src/styles/styles.css";
import "../src/feedback/styles.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { NotificationQueue } from "../src/feedback/index.js";
import {
  Button,
  Input,
  MultiSelect,
  PasswordInput,
  StatusIndicator,
  Textarea,
  TextInput,
  type StatusIndicatorProps,
} from "../src/index.js";
import { all, one, paint, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const tones = ["success", "warning", "danger", "info", "neutral"] as const satisfies StatusIndicatorProps["tone"][];
const edge = (element: Element) => {
  const { borderTopStyle, borderTopWidth, borderTopColor, boxShadow } = getComputedStyle(element);
  return { border: [borderTopStyle, borderTopWidth, borderTopColor].join(" "), boxShadow };
};
/** The second pixel of the edge. It does not change the size of the field. */
const ring = () => paint("inset 0 0 0 1px var(--aq-danger)", "box-shadow");
const field = (label: string) => page.getByLabelText(label, { exact: true }).element();

for (const appearance of schemes) {
  test(`${appearance} a status has an edge that a light button lacks`, async () => {
    await render(
      <>
        {tones.map((tone) => (
          <StatusIndicator key={tone} tone={tone} data-testid={tone}>
            Late
          </StatusIndicator>
        ))}
        <Button variant="light" data-testid="button">
          Review
        </Button>
      </>,
      { appearance, accent: "coral" },
    );
    for (const tone of tones) expect(edge(one(tone)).border).toBe(`solid 1px ${token(`--aq-${tone}-border`)}`);
    expect(getComputedStyle(one("button")).borderTopColor).toBe("rgba(0, 0, 0, 0)");
  });

  test(`${appearance} an invalid field has a thicker edge than a focused valid one`, async () => {
    const invalid = { error: "Enter NW- followed by digits." };
    await render(
      <>
        <TextInput label="Station" />
        <TextInput label="Reference" {...invalid} />
        <TextInput label="Filled" variant="filled" {...invalid} />
        <PasswordInput label="Code" id="code" {...invalid} />
        <Textarea label="Notes" {...invalid} />
        <TextInput label="Bare" variant="unstyled" {...invalid} />
        <TextInput label="Locked" disabled {...invalid} />
        <Input.Wrapper label="Nested">
          <Input
            error
            aria-label="Nested"
            rightSection={<Input variant="unstyled" size="xs" aria-label="Unit" defaultValue="cm" />}
          />
        </Input.Wrapper>
      </>,
      { appearance, accent: "coral" },
    );
    const danger = `solid 1px ${token("--aq-danger")}`;
    for (const label of ["Reference", "Filled", "Notes"])
      expect.soft(edge(field(label)), label).toEqual({ border: danger, boxShadow: ring() });
    // The visible frame of a password is around its native field.
    expect(edge(field("Code").closest(".aq-input")!)).toEqual({ border: danger, boxShadow: ring() });
    for (const label of ["Station", "Bare", "Locked", "Unit"])
      expect.soft(edge(field(label)).boxShadow, label).toBe("none");
    const { height } = field("Station").getBoundingClientRect();
    expect(field("Reference").getBoundingClientRect().height).toBe(height);
    (field("Station") as HTMLElement).focus();
    expect(edge(field("Station")).boxShadow).toBe("none");
    expect(getComputedStyle(field("Station")).outlineOffset).toBe("2px");
    (field("Reference") as HTMLElement).focus();
    expect(edge(field("Reference"))).toEqual({ border: danger, boxShadow: ring() });
    expect(getComputedStyle(field("Reference")).outlineColor).toBe(token("--aq-focus"));
  });
}

test("a field of pills has one thick edge when it is invalid", async () => {
  await render(<MultiSelect label="Tides" data={["High", "Low"]} defaultValue={["High"]} error="Choose two" />);
  const framed = all(".aq-input").map((element) => edge(element).boxShadow);
  expect(framed.filter((shadow) => shadow !== "none")).toEqual([ring()]);
});

test("a notice keeps one frame around its status", async () => {
  await render(
    <NotificationQueue
      label="Updates"
      items={[{ id: "1", message: "Log saved", tone: "success" }]}
      onDismiss={() => {}}
    />,
  );
  const status = document.querySelector(".aq-status")!;
  expect(getComputedStyle(status).borderTopWidth).toBe("0px");
  expect(getComputedStyle(status.closest("li")!).borderTopWidth).toBe("1px");
});
