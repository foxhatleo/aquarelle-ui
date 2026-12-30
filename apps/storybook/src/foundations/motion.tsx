import { Button, Group, Switch, Text, Title, useReducedMotion } from "@aquarelle-ui/react";
import { durations, motion } from "@aquarelle-ui/react/motion";
import { useState, type CSSProperties } from "react";

import { pageUrl } from "../catalog/links";
import { Chapter, PageLink } from "../reference";
import { TokenName } from "./token-name";

const uses = {
  fast: {
    job: "Answer the pointer or the keyboard.",
    where: "Buttons, tabs, links, fields, tooltips and progress bars",
  },
  standard: {
    job: "Open or change content in its place.",
    where: "Disclosure, Reveal, Accordion, NavLink, Menu, Popover, HoverCard, SegmentedControl, Tabs and Burger",
  },
  overlay: {
    job: "Bring in a surface that covers the page.",
    where: "Modal, Drawer, ConfirmDialog and CommandPalette",
  },
} satisfies Record<keyof typeof durations, { job: string; where: string }>;

function Curve() {
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = (motion.ease.match(/[\d.]+/g) ?? []).map(Number);
  return (
    <svg className="motion-curve" viewBox="-2 -2 104 104" role="img" aria-label="Fast at first, then slowing to a stop">
      <path d="M0 0V100H100" stroke="var(--aq-border-control)" />
      <path
        d={`M0 100C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0`}
        stroke="var(--aq-accent)"
        strokeWidth="3"
      />
    </svg>
  );
}

export function Motion() {
  const reduced = useReducedMotion();
  const [still, hold] = useState(false);
  const [moved, move] = useState(false);
  return (
    <Chapter
      section="Foundations"
      title="Motion"
      description="Use short transitions for feedback and longer ones for changes of context. Always communicate the final state without requiring animation."
    >
      <div className="plate">
        <Title order={2}>Duration</Title>
        <Group justify="space-between">
          <Switch
            label="Preview reduced motion"
            description={reduced ? "Your system already reduces motion." : undefined}
            checked={reduced || still}
            disabled={reduced}
            onChange={(event) => hold(event.currentTarget.checked)}
          />
          <Button onClick={() => move(!moved)}>Replay</Button>
        </Group>
        <ul className="motion-list" data-moved={moved || undefined} data-still={still || undefined}>
          {Object.entries(durations).map(([key, milliseconds]) => {
            const { job, where } = uses[key as keyof typeof durations];
            return (
              <li key={key}>
                <TokenName name={"--aq-motion-" + key} value={milliseconds + " milliseconds"} />
                <Text>{job}</Text>
                <div className="motion-track" aria-hidden="true">
                  <span style={{ "--time": `var(--aq-motion-${key})` } as CSSProperties} />
                </div>
                <Text c="text-muted">{where}</Text>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="plate">
        <Title order={2}>Curve</Title>
        <Group>
          <Curve />
          <div className="motion-notes">
            <TokenName name="--aq-motion-ease" value={motion.ease} />
            <div className="aq-prose" style={{ marginBlockStart: "var(--aq-space-xs)" }}>
              <p>
                The components share this curve. It moves most of the way at once, so a short transition still reads as
                a movement, and slows down before it stops.
              </p>
            </div>
          </div>
        </Group>
      </div>
      <article className="aq-prose">
        <h2>In your own components</h2>
        <p>
          Use the variables in CSS. In code, import <code>durations</code> for milliseconds and <code>motion</code> for
          CSS values from <code>@aquarelle-ui/react/motion</code>. Move something by a few pixels, only to show where it
          came from, and let it leave at least as fast as it arrived.
        </p>
        <h2>Reduced motion</h2>
        <p>
          Put a transition inside <code>@media (prefers-reduced-motion: no-preference)</code> and show the end state
          without it. Use <code>useReducedMotion</code> for movement that code starts. The current system preference is{" "}
          {reduced ? "reduced motion" : "standard motion"}.
        </p>
        <h2>Components that move</h2>
        <p>
          Use <PageLink href={pageUrl("Disclosure")}>Disclosure</PageLink> for an expandable section with its own
          control. Use <PageLink href={pageUrl("Reveal")}>Reveal</PageLink> when another interaction controls
          visibility.
        </p>
      </article>
    </Chapter>
  );
}
