import type {
  Autocomplete,
  Combobox,
  ComboboxChevron,
  ComboboxEmpty,
  ComboboxEventsTarget,
  ComboboxSearch,
  ComboboxTarget,
  Fieldset,
  Input,
  InputClearButton,
  InputPlaceholder,
  InputWrapper,
  MantineTheme,
  MultiSelect,
  NumberInput,
  PasswordInput,
  PinInput,
  Select,
  TagsInput,
} from "@mantine/core";

import { dropdown, type Labels, step } from "./shared.js";

const options = { classNames: { option: "aq-option aq-hover", dropdown } };
const chevron = "var(--aq-text-muted)";
const selection = { withAlignedLabels: true, chevronColor: chevron };
// Mantine marks every Select without a search as read-only inside, so only the Select itself knows which one is locked.
// As a default prop, this sees its props. The classNames of an application replace it.
type Field = { readOnly?: boolean | undefined; pointer?: boolean | undefined };
const locked = (_: MantineTheme, { readOnly }: Field) => (readOnly ? { wrapper: "aq-read-only" } : {});
// Mantine leaves these roles to the application. Select and its relatives already set them.
const expandable = { defaultProps: { withExpandedAttribute: true } };
const pills = { ...options.classNames, pill: "aq-pill" };
const box = (size: string | number | undefined): Record<string, string | undefined> => ({
  "--input-height": step("control", size),
  // The most that an icon button inside can take, so that 4px stay free above and below.
  "--aq-fit": "calc(var(--input-height) - 0.5rem)",
  "--input-bd-focus": "var(--aq-focus)",
  // A field that holds a chosen value or one line of a text area is no taller than the other small fields.
  "--input-padding-y-xs": "calc(var(--aq-space-2xs) * var(--mantine-scale))",
});
export function fields(labels: Labels) {
  return {
    NumberInput: {
      classNames: { input: "aq-tabular aq-number", controls: "aq-step-controls", control: "aq-step-control aq-hover" },
    } satisfies Parameters<typeof NumberInput.extend>[0],
    Select: { ...options, defaultProps: { ...selection, classNames: locked } } satisfies Parameters<
      typeof Select.extend
    >[0],
    MultiSelect: { classNames: pills, defaultProps: selection } satisfies Parameters<typeof MultiSelect.extend>[0],
    Combobox: { classNames: { ...options.classNames, search: "aq-menu-search" } } satisfies Parameters<
      typeof Combobox.extend
    >[0],
    ComboboxTarget: expandable satisfies Parameters<typeof ComboboxTarget.extend>[0],
    ComboboxEventsTarget: expandable satisfies Parameters<typeof ComboboxEventsTarget.extend>[0],
    // The search is on the page only while its list is open.
    ComboboxSearch: { defaultProps: { role: "combobox", "aria-expanded": true } } satisfies Parameters<
      typeof ComboboxSearch.extend
    >[0],
    // A list may hold options only, so the words for an empty result are one that cannot be chosen.
    ComboboxEmpty: {
      defaultProps: { role: "option", "aria-selected": false, "aria-disabled": true },
    } satisfies Parameters<typeof ComboboxEmpty.extend>[0],
    // NativeSelect draws this chevron without a color prop of its own.
    ComboboxChevron: { defaultProps: { color: chevron } } satisfies Parameters<typeof ComboboxChevron.extend>[0],
    Autocomplete: options satisfies Parameters<typeof Autocomplete.extend>[0],
    TagsInput: { classNames: pills } satisfies Parameters<typeof TagsInput.extend>[0],
    Input: {
      // Password, tag and file fields hold no read-only input of their own, but they pass their props on.
      classNames: (_, { readOnly, pointer }: Field) => ({
        input: "aq-input aq-focus",
        wrapper: readOnly && !pointer ? "aq-input-wrapper aq-read-only" : "aq-input-wrapper",
      }),
      vars: (_, { size }) => ({ wrapper: box(size) }),
    } satisfies Parameters<typeof Input.extend>[0],
    // Mantine paints the color of the field on it, which would hide the hover.
    InputClearButton: {
      defaultProps: { variant: "subtle", style: { pointerEvents: "all" } },
      classNames: { root: "aq-close aq-clear aq-hover" },
    } satisfies Parameters<typeof InputClearButton.extend>[0],
    InputPlaceholder: { classNames: { placeholder: "aq-placeholder" } } satisfies Parameters<
      typeof InputPlaceholder.extend
    >[0],
    PasswordInput: {
      defaultProps: {
        visibilityToggleFocusable: true,
        visibilityToggleButtonProps: { "aria-label": labels.togglePassword ?? "Toggle password visibility" },
      },
    } satisfies Parameters<typeof PasswordInput.extend>[0],
    // Mantine's circle in an empty cell looks like a radio button.
    PinInput: {
      defaultProps: { placeholder: "", size: "md" },
      classNames: { root: "aq-cells", input: "aq-tabular" },
      // Mantine reads this width without the default above. Take that of the height, so that a cell is square.
      vars: (_, { size = "md" }) => ({ root: { "--pin-input-size": step("control", size) } }),
    } satisfies Parameters<typeof PinInput.extend>[0],
    Fieldset: {
      // A field label gets its weight from Mantine's own class, which a legend lacks. The second class only adds it.
      classNames: (_, { variant }) => ({
        root: variant === "unstyled" ? "" : "aq-paper",
        legend: "aq-field-label aq-heading-cell",
      }),
    } satisfies Parameters<typeof Fieldset.extend>[0],
    InputWrapper: {
      classNames: {
        root: "aq-field",
        required: "aq-field-required",
        label: "aq-field-label",
        description: "aq-field-note aq-field-help",
        error: "aq-field-note aq-field-feedback",
        success: "aq-field-note aq-field-feedback",
      },
    } satisfies Parameters<typeof InputWrapper.extend>[0],
  };
}
