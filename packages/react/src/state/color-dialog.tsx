"use client";
import {
  Box,
  CheckIcon,
  ColorSwatch,
  Group,
  isLightColor,
  SimpleGrid,
  Stack,
  Text,
  useDirection,
  useMantineTheme,
  useProps,
  VisuallyHidden,
  type ColorInputProps,
  type ColorPickerProps,
} from "@mantine/core";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

import { useLocale } from "../provider/localization.js";
import { Button } from "./actions.js";
import { ColorArea, ColorSlider, HexField, NumberField } from "./color-controls.js";
import { useColorLabels } from "./color-labels.js";
import { hasAlpha, hslOf, read, rgbOf, withHsl, withHsv, withRgb, write, type Color } from "./color-math.js";
import { Modal } from "./overlays.js";

// An application that never opens this dialog should not load its styles either, so they are here and not in the
// stylesheet. The numbers keep their width and the area takes the rest. The large factor lets the numbers grow only on a
// row of their own.
const styles = {
  editor: {
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--aq-space-sm)",
    // The classes of Mantine's picker read these.
    "--cp-saturation-height": "auto",
    "--mantine-color-blue-filled": "var(--aq-focus)",
  } as CSSProperties,
  surfaces: {
    flex: "999 1 11rem",
    display: "grid",
    gridTemplateRows: "minmax(11rem, 1fr) auto",
    // Mantine paints the area 1 pixel larger than its box on each side, and the sliders as much wider. With the space
    // that a slider has around it, all three stand 8 pixels apart. The last one ends level with the fields.
    gap: 6,
    padding: 1,
    marginBlockEnd: -4,
  },
  sliders: { display: "grid", gap: 2 },
  numbers: { flex: "1 1 14.5rem" },
  sides: { display: "grid", gridTemplateColumns: "1fr 1fr" },
  side: {
    inlineSize: "100%",
    blockSize: "2.5rem",
    marginBlockEnd: "var(--aq-space-2xs)",
  },
  // As in an empty field.
  none: {
    border: "1px solid var(--aq-border-control)",
    background:
      "linear-gradient(to top right, transparent calc(50% - 0.5px), var(--aq-border-control) 0 calc(50% + 0.5px), transparent 0)",
  },
} satisfies Record<string, CSSProperties>;

const group = (label: string) => ({ role: "group", "aria-label": label });

/** Say the color once it has stayed the same for a moment, and never during a drag. */
function useAnnouncement(code: string, held: boolean) {
  const [said, say] = useState<string>();
  const last = useRef(code);
  useEffect(() => {
    if (held || code === last.current) return;
    const timer = setTimeout(() => {
      last.current = code;
      say(code);
    }, 600);
    return () => clearTimeout(timer);
  }, [code, held]);
  return said;
}

/** The two colors touch, so that a small difference shows. Their codes say the same in words. */
function Comparison({ before, after }: { before: string | undefined; after: string }) {
  const labels = useColorLabels();
  const { dir } = useDirection();
  const corners = [
    "var(--aq-radius-control) 0 0 var(--aq-radius-control)",
    "0 var(--aq-radius-control) var(--aq-radius-control) 0",
  ];
  if (dir === "rtl") corners.reverse();
  const sides = [
    { name: labels.before, code: before, radius: corners[0]! },
    { name: labels.after, code: after, radius: corners[1]! },
  ];
  return (
    <div style={styles.sides}>
      {sides.map(({ name, code, radius }) => (
        <div key={name}>
          {code === undefined ? (
            <div className="aq-color-preview" style={{ ...styles.side, ...styles.none, borderRadius: radius }} />
          ) : (
            <ColorSwatch aria-hidden className="aq-color-swatch" color={code} radius={radius} style={styles.side} />
          )}
          <Text size="xs" c="dimmed">
            {name}
          </Text>
          <Text size="xs">{code === undefined ? labels.none : <bdi className="aq-identifier">{code}</bdi>}</Text>
        </div>
      ))}
    </div>
  );
}

function Swatches({
  colors,
  code,
  onPick,
}: {
  colors: readonly string[];
  code: string;
  onPick: (color: Color) => void;
}) {
  const labels = useColorLabels();
  return (
    <Group {...group(labels.swatches)} gap="xs">
      {colors.map((text, i) => {
        const color = read(text);
        // The small picker can show names that only a browser understands. There is no number to edit in those.
        if (!color) return null;
        const chosen = write("hexa", color) === code;
        return (
          <ColorSwatch
            key={i}
            component="button"
            type="button"
            className="aq-color-swatch"
            aria-label={text}
            aria-pressed={chosen}
            color={text}
            size="var(--aq-control-compact-xs)"
            radius="sm"
            onClick={() => onPick(color)}
          >
            {chosen && <CheckIcon size="40%" color={isLightColor(write("hex", color)) ? "black" : "white"} />}
          </ColorSwatch>
        );
      })}
    </Group>
  );
}

interface EditorProps {
  /** The value of the field. Text that is not a color counts as an empty field. */
  from: string;
  format: NonNullable<ColorInputProps["format"]>;
  swatches?: readonly string[] | undefined;
  onCancel: () => void;
  onApply: (value: string) => void;
}
function useColor(from: string) {
  const { colors, primaryColor } = useMantineTheme();
  const [before] = useState(() => read(from));
  // An empty field starts from the accent, which is neither gray nor at an edge of the area.
  const [color, show] = useState(() => before ?? read(colors[primaryColor]?.[6] ?? "") ?? read("#808080")!);
  // Enter takes the color in the same press that finishes the text of a field.
  const latest = useRef(color);
  const change = (next: (color: Color) => Color) => {
    latest.current = next(latest.current);
    show(latest.current);
  };
  return { before, color, latest, change };
}

function Editor({ from, format, swatches, onCancel, onApply }: EditorProps) {
  const labels = useColorLabels();
  const locale = useLocale();
  // The theme names the sliders of the small picker, so take the names from there.
  const names = useProps<Pick<ColorPickerProps, "saturationLabel" | "hueLabel" | "alphaLabel">, null>(
    "ColorPicker",
    null,
    {},
  );
  const { before, color, latest, change } = useColor(from);
  const [held, hold] = useState(false);
  const alpha = hasAlpha(format);
  // An opacity of 100% needs no digits of its own.
  const codeOf = (shown: Color) => write(alpha && shown.alpha < 1 ? "hexa" : "hex", shown);
  const code = codeOf(color);
  const said = useAnnouncement(code, held);
  const [{ r, g, b }, { h, s, l }] = [rgbOf(color), hslOf(color)];
  const opacity = Math.round(color.alpha * 100);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const sign = percent.formatToParts(0).find(({ type }) => type === "percentSign")?.value;
  const degrees = new Intl.NumberFormat(locale, { style: "unit", unit: "degree", unitDisplay: "narrow" });
  const { hueLabel = "", alphaLabel = "", saturationLabel = "" } = names;
  function finish(event: KeyboardEvent<HTMLElement>) {
    const field = event.target;
    if (event.key !== "Enter" || event.nativeEvent.isComposing || !(field instanceof HTMLInputElement)) return;
    event.preventDefault();
    field.blur();
    onApply(write(format, latest.current));
  }
  return (
    // A form around the field hears of the new color only, and not of every number on the way there.
    <Box onChange={(event) => event.stopPropagation()} onKeyDown={finish}>
      <Stack gap="sm">
        <div style={styles.editor}>
          <div style={styles.surfaces}>
            <ColorArea
              label={saturationLabel}
              text={labels.position(Math.round(color.saturation), Math.round(color.value))}
              color={color}
              onHold={hold}
              onChange={(next) => change((now) => withHsv(now, next))}
            />
            <div style={styles.sliders}>
              <ColorSlider
                label={hueLabel}
                text={degrees.format(h)}
                value={color.hue}
                max={360}
                onHold={hold}
                onChange={(hue) => change((now) => withHsv(now, { hue }))}
              />
              {alpha && (
                <ColorSlider
                  label={alphaLabel}
                  text={percent.format(opacity / 100)}
                  value={color.alpha * 100}
                  max={100}
                  through={write("hex", color)}
                  onHold={hold}
                  onChange={(next) => change((now) => ({ ...now, alpha: next / 100 }))}
                />
              )}
            </div>
          </div>
          <Stack gap="sm" style={styles.numbers}>
            <Comparison before={before && codeOf(before)} after={code} />
            <SimpleGrid cols={3} spacing="xs" {...group(labels.rgb)}>
              <NumberField
                label={labels.red}
                value={r}
                max={255}
                onChange={(n) => change((c) => withRgb(c, { r: n }))}
              />
              <NumberField
                label={labels.green}
                value={g}
                max={255}
                onChange={(n) => change((c) => withRgb(c, { g: n }))}
              />
              <NumberField
                label={labels.blue}
                value={b}
                max={255}
                onChange={(n) => change((c) => withRgb(c, { b: n }))}
              />
            </SimpleGrid>
            <SimpleGrid cols={3} spacing="xs" {...group(labels.hsl)}>
              <NumberField
                label={hueLabel}
                value={h}
                max={360}
                unit="°"
                onChange={(n) => change((c) => withHsl(c, { h: n }))}
              />
              <NumberField
                label={labels.saturation}
                value={s}
                max={100}
                unit={sign}
                onChange={(n) => change((c) => withHsl(c, { s: n }))}
              />
              <NumberField
                label={labels.lightness}
                value={l}
                max={100}
                unit={sign}
                onChange={(n) => change((c) => withHsl(c, { l: n }))}
              />
            </SimpleGrid>
            <SimpleGrid cols={3} spacing="xs">
              <HexField
                label={labels.hex}
                color={color}
                style={{ gridColumn: alpha ? "span 2" : "span 3" }}
                onChange={(next) => change(() => next)}
              />
              {alpha && (
                <NumberField
                  label={alphaLabel}
                  value={opacity}
                  max={100}
                  unit={sign}
                  onChange={(n) => change((c) => ({ ...c, alpha: n / 100 }))}
                />
              )}
            </SimpleGrid>
          </Stack>
        </div>
        {!!swatches?.length && (
          <Swatches colors={swatches} code={write("hexa", color)} onPick={(next) => change(() => next)} />
        )}
      </Stack>
      <VisuallyHidden component="output">{said && labels.changed(said)}</VisuallyHidden>
      <div className="aq-dialog-footer">
        <Button variant="default" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button onClick={() => onApply(write(format, color))}>{labels.apply}</Button>
      </div>
    </Box>
  );
}

/** Loaded when it is first needed. Its owner returns the focus. Each `visit` starts from the value of the field. */
export function ColorDialog({
  opened,
  visit,
  onCancel,
  onApply,
  ...rest
}: EditorProps & { opened: boolean; visit: number }) {
  const { title } = useColorLabels();
  return (
    <Modal opened={opened} onClose={onCancel} title={<bdi>{title}</bdi>} size="36rem" returnFocus={false}>
      <Editor key={visit} {...rest} onCancel={onCancel} onApply={onApply} />
    </Modal>
  );
}
