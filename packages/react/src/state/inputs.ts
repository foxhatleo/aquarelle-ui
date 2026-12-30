"use client";
import {
  Autocomplete as BaseAutocomplete,
  type AutocompleteProps as BaseAutocompleteProps,
  Checkbox as BaseCheckbox,
  CheckboxGroupContext,
  CheckboxIndicator as BaseCheckboxIndicator,
  type CheckboxIndicatorProps as BaseCheckboxIndicatorProps,
  type CheckboxProps as BaseCheckboxProps,
  Chip as BaseChip,
  type ChipProps as BaseChipProps,
  MultiSelect as BaseMultiSelect,
  type MultiSelectProps as BaseMultiSelectProps,
  NumberInput as BaseNumberInput,
  type NumberInputNumericType,
  type NumberInputProps as BaseNumberInputProps,
  PasswordInput as BasePasswordInput,
  type PasswordInputProps as BasePasswordInputProps,
  type Primitive,
  Radio as BaseRadio,
  RadioGroupContext,
  RadioIndicator as BaseRadioIndicator,
  type RadioIndicatorProps as BaseRadioIndicatorProps,
  type RadioProps as BaseRadioProps,
  Select as BaseSelect,
  type SelectProps as BaseSelectProps,
  Switch as BaseSwitch,
  SwitchGroupContext,
  type SwitchProps as BaseSwitchProps,
  TagsInput as BaseTagsInput,
  type TagsInputProps as BaseTagsInputProps,
  TextInput as BaseTextInput,
  type TextInputProps as BaseTextInputProps,
} from "@mantine/core";
import type { ReactNode } from "react";

import type { CheckboxGroup, ChipGroup, RadioGroup, SwitchGroup } from "../components/fields.js";
import type { Colored, Framed, Members, Strict, StrictProps } from "../components/props.js";
import { boxEdge, withGroupSize } from "./choice-size.js";

// React throws when an input element receives content, although the inherited DOM types allow it.
// These are Mantine's own components with narrower types. Plain aliases let bundlers drop the unused ones.
type Markup = "dangerouslySetInnerHTML";
export type Content = "children" | Markup;

export type TextInputProps = StrictProps<Omit<BaseTextInputProps, Content>>;
export const TextInput: Strict<typeof BaseTextInput, TextInputProps> = BaseTextInput;
export type PasswordInputProps = StrictProps<Omit<BasePasswordInputProps, Content>>;
export const PasswordInput: Strict<typeof BasePasswordInput, PasswordInputProps> = BasePasswordInput;
export type AutocompleteProps = StrictProps<Omit<BaseAutocompleteProps, Content>>;
export const Autocomplete: Strict<typeof BaseAutocomplete, AutocompleteProps> = BaseAutocomplete;
export type TagsInputProps = StrictProps<Omit<BaseTagsInputProps, Content>, Framed>;
export const TagsInput: Strict<typeof BaseTagsInput, TagsInputProps> = BaseTagsInput;

type CheckboxParts = {
  Group: typeof CheckboxGroup;
  Indicator: Strict<typeof BaseCheckboxIndicator, StrictProps<BaseCheckboxIndicatorProps, Colored>>;
};
export type CheckboxProps = StrictProps<Omit<BaseCheckboxProps, Markup>, Colored>;
export const Checkbox: Strict<typeof BaseCheckbox, CheckboxProps, CheckboxParts> = /* @__PURE__ */ withGroupSize(
  BaseCheckbox,
  CheckboxGroupContext,
  boxEdge,
);
type RadioParts = {
  Group: typeof RadioGroup;
  Indicator: Strict<typeof BaseRadioIndicator, StrictProps<BaseRadioIndicatorProps, Colored>>;
};
export type RadioProps = StrictProps<Omit<BaseRadioProps, Markup>, Colored>;
export const Radio: Strict<typeof BaseRadio, RadioProps, RadioParts> = /* @__PURE__ */ withGroupSize(
  BaseRadio,
  RadioGroupContext,
  boxEdge,
);
export type SwitchProps = StrictProps<Omit<BaseSwitchProps, Markup>, Colored>;
export const Switch: Strict<typeof BaseSwitch, SwitchProps, { Group: typeof SwitchGroup }> =
  /* @__PURE__ */ withGroupSize(BaseSwitch, SwitchGroupContext);
export type ChipProps = StrictProps<Omit<BaseChipProps, Markup>, Colored>;
export const Chip: Strict<typeof BaseChip, ChipProps, { Group: typeof ChipGroup }> = BaseChip;

export type SelectProps<Value extends Primitive = string> = StrictProps<Omit<BaseSelectProps<Value>, Content>>;
export const Select: (<Value extends Primitive = string>(props: SelectProps<Value>) => ReactNode) &
  Members<typeof BaseSelect, SelectProps> = BaseSelect;
export type MultiSelectProps<Value extends Primitive = string> = StrictProps<
  Omit<BaseMultiSelectProps<Value>, Content>,
  Framed
>;
export const MultiSelect: (<Value extends Primitive = string>(props: MultiSelectProps<Value>) => ReactNode) &
  Members<typeof BaseMultiSelect, MultiSelectProps> = BaseMultiSelect;
export type NumberInputProps<Value extends NumberInputNumericType = number> = StrictProps<
  Omit<BaseNumberInputProps<Value>, Content>
>;
export const NumberInput: (<Value extends NumberInputNumericType = number>(
  props: NumberInputProps<Value>,
) => ReactNode) &
  Members<typeof BaseNumberInput, NumberInputProps> = BaseNumberInput;
