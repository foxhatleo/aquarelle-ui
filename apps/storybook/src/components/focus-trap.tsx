import { Button, FocusTrap, Group, Stack } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = { active: false };
export function Example({ active = false, ...props }: Partial<Parameters<typeof FocusTrap>[0]> = defaults) {
  return <Review key={String(active)} initial={active} {...props} />;
}
function Review({ initial, ...props }: { initial: boolean } & Partial<Parameters<typeof FocusTrap>[0]>) {
  const [trapped, toggle] = useState(initial);
  return (
    <FocusTrap {...props} active={trapped}>
      <Stack
        gap="sm"
        onKeyDown={(e) => {
          if (e.key === "Escape") toggle(false);
        }}
      >
        <Group gap="sm">
          <Button aria-pressed={trapped} onClick={() => toggle(true)}>
            Review
          </Button>
          <Button variant="default" onClick={() => toggle(false)}>
            Release focus
          </Button>
        </Group>
        <output>
          <bdi>
            {trapped ? "Focus is contained. Press Escape to release." : "Focus is free. Choose Review to keep it here."}
          </bdi>
        </output>
      </Stack>
    </FocusTrap>
  );
}
