import { expect, test } from "vitest";

import { Button, Group } from "../src/index.js";
import { all } from "./contrast.js";
import { render } from "./render.js";

test("the actions of a Group stand 12px apart, unless it sets a gap", async () => {
  await render(
    <>
      <Group>
        <Button>Save</Button>
        <Button>Cancel</Button>
      </Group>
      <Group gap="xs">
        <Button>Save</Button>
        <Button>Cancel</Button>
      </Group>
    </>,
  );
  const [first, second, third, fourth] = all("button").map((button) => button.getBoundingClientRect());
  expect(second!.left - first!.right).toBeCloseTo(12, 1);
  expect(fourth!.left - third!.right).toBeCloseTo(8, 1);
});
