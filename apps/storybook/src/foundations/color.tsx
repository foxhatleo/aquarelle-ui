import { SegmentedControl, SimpleGrid, Stack, Text, Title, UnstyledButton } from "@aquarelle-ui/react";
import {
  accents,
  contrast,
  palettes,
  semanticColors,
  type Accent,
  type ColorRole,
  type Scheme,
} from "@aquarelle-ui/tokens";
import type { CSSProperties } from "react";

import { colorGroups, colorRoles } from "../catalog/token-roles";
import { Chapter } from "../reference";
import { useChoice, useToolbar } from "./toolbar";

type Colors = Record<ColorRole, string>;

function Palettes({ picked, pick }: { picked: Accent; pick: (accent: Accent) => void }) {
  return (
    <Stack gap="xs" className="plate">
      <div className="ramp" aria-hidden="true">
        <span>Step</span>
        <div className="grid-swatches">
          {palettes[picked].map((value, index) => (
            <span key={value}>{index}</span>
          ))}
        </div>
      </div>
      {accents.map((accent) => (
        <UnstyledButton className="ramp" key={accent} aria-pressed={picked === accent} onClick={() => pick(accent)}>
          <span>{accent}</span>
          <span className="grid-swatches" aria-hidden="true">
            {palettes[accent].map((color, index) => (
              <span key={color} className="swatch" title={`Step ${index} (${color})`} style={{ background: color }} />
            ))}
          </span>
        </UnstyledButton>
      ))}
    </Stack>
  );
}

function Steps({ accent, colors }: { accent: Accent; colors: Colors }) {
  return (
    <SimpleGrid cols={{ base: 2, xs: 5, md: 10 }} spacing="xs">
      {palettes[accent].map((color, step) => (
        <Stack key={color} gap="xs">
          <span className="sample-color" style={{ background: color }} />
          <Text size="xs" className="aq-tabular">
            {step} <bdi className="aq-identifier">{color}</bdi>
          </Text>
          <Text size="xs" c="text-muted">
            {Object.entries(colors)
              .filter(([role, value]) => value === color && /accent|focus|selection/.test(role))
              .map(([role]) => role)
              .join(", ")}
          </Text>
        </Stack>
      ))}
    </SimpleGrid>
  );
}

function paint(role: ColorRole, colors: Colors): CSSProperties {
  const color = colors[role];
  const partner = colors[colorRoles[role].pair];
  if (/border|^focus/.test(role)) return { background: partner, color: colors.text, borderColor: color };
  if (/^(bg|surface)|-(bg|fill|subtle|hover|pressed)$/.test(role) && !role.startsWith("on-"))
    return { background: color, color: partner };
  return { background: partner, color };
}

function Role({ role, light, dark }: { role: ColorRole; light: Colors; dark: Colors }) {
  const { purpose, pair } = colorRoles[role];
  return (
    <li>
      <div>
        <code className="aq-identifier">--aq-{role}</code>
        <Text>{purpose}</Text>
        <Text size="xs" c="text-muted">
          Shown with <code className="aq-identifier">--aq-{pair}</code>
        </Text>
      </div>
      {Object.entries({ Light: light, Dark: dark }).map(([scheme, colors]) => (
        <div key={scheme}>
          <div className="role-sample" data-edge={/border|^focus/.test(role) || undefined} style={paint(role, colors)}>
            <span>{scheme}</span> <span>{contrast(colors[role], colors[pair]).toFixed(2)}</span>
          </div>
          <Text size="xs">
            <bdi className="aq-identifier">{colors[role]}</bdi>
          </Text>
        </div>
      ))}
    </li>
  );
}

export function Color() {
  const toolbar = useToolbar();
  const [accent, pickAccent] = useChoice<Accent>(toolbar.accent);
  const [scheme, pickScheme] = useChoice<Scheme>(toolbar.scheme);
  const themes = { light: semanticColors(accent, "light"), dark: semanticColors(accent, "dark") };
  const colors = themes[scheme];
  const roles = Object.keys(colorRoles) as ColorRole[];
  return (
    <Chapter
      section="Foundations"
      title="Color"
      description="Choose a color by its role. Select a palette to compare its values. The toolbar applies an accent to the whole guide."
    >
      <Palettes picked={accent} pick={pickAccent} />
      <div className="aq-prose hint">
        <p>
          Status colors stay the same under every accent. Aqua and Indigo sit close to information, Rose and Coral to
          danger, Clay and Amber to warning, Sage, Jade and Lagoon to success. A status keeps its words, mark and edge
          under each of them. When the accent is near, use the default variant for a button beside a status.
        </p>
        <p>
          Aqua keeps this place on purpose. Readers expect blue on links and primary actions, and a step towards cyan
          would make it hard to tell from Lagoon. For screens with many information messages, choose an accent further
          from blue.
        </p>
      </div>
      <Stack gap="lg" mt="xl">
        <div className="aq-prose">
          <h2 aria-live="polite">
            {accent[0]?.toUpperCase()}
            {accent.slice(1)} tokens
          </h2>
          <p>Each step of the ramp takes other roles in light and dark.</p>
        </div>
        <SegmentedControl
          aria-label="Token appearance"
          data={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          value={scheme}
          style={{ alignSelf: "start" }}
          onChange={(value) => pickScheme(value === "dark" ? "dark" : "light")}
        />
        <Steps accent={accent} colors={colors} />
        <output>
          Filled buttons in {accent} have a contrast ratio of{" "}
          {contrast(colors["on-accent"], colors["accent-fill"]).toFixed(2)} to 1 in {scheme} mode.
        </output>
        <div className="aq-prose">
          <h2>Roles</h2>
          <p>
            Each sample sets a role on the color it belongs with. The number is the contrast between the two. Text needs
            4.5 to 1, and an edge that identifies a control needs 3 to 1.
          </p>
        </div>
        {Object.entries(colorGroups).map(([group, pattern]) => (
          <section key={group}>
            <Title order={3} size="h4">
              {group}
            </Title>
            <ul className="role-list">
              {roles
                .filter((role) => pattern.test(role))
                .map((role) => (
                  <Role key={role} role={role} {...themes} />
                ))}
            </ul>
          </section>
        ))}
      </Stack>
    </Chapter>
  );
}
