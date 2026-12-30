"use client";
import {
  CheckboxGroup as BaseCheckboxGroup,
  type CheckboxGroupProps as BaseCheckboxGroupProps,
  RadioGroup as BaseRadioGroup,
  type RadioGroupProps as BaseRadioGroupProps,
  SwitchGroup as BaseSwitchGroup,
  type SwitchGroupProps as BaseSwitchGroupProps,
  SegmentedControl as BaseSegmentedControl,
  type SegmentedControlProps as BaseSegmentedControlProps,
  ChipGroup as BaseChipGroup,
  type ChipGroupProps as BaseChipGroupProps,
  type Primitive,
  InputLabel as BaseInputLabel,
  type InputLabelProps as BaseInputLabelProps,
  InputWrapper as BaseInputWrapper,
  type InputWrapperProps as BaseInputWrapperProps,
  Input as BaseInput,
  type InputProps as BaseInputProps,
  Fieldset as BaseFieldset,
  type FieldsetProps as BaseFieldsetProps,
  NativeSelect as BaseNativeSelect,
  type NativeSelectProps as BaseNativeSelectProps,
  Textarea as BaseTextarea,
  type TextareaProps as BaseTextareaProps,
  Combobox as BaseCombobox,
  type ComboboxProps as BaseComboboxProps,
  Slider as BaseSlider,
  type SliderProps as BaseSliderProps,
  Rating as BaseRating,
  type RatingProps as BaseRatingProps,
  PinInput as BasePinInput,
  type PinInputProps as BasePinInputProps,
} from "@mantine/core";
import type { ReactNode } from "react";

import type { Colored, Framed, Members, Strict, StrictProps } from "./props.js";

export type InputLabelProps = StrictProps<BaseInputLabelProps>;
export const InputLabel: Strict<typeof BaseInputLabel, InputLabelProps> = BaseInputLabel;
export type InputWrapperProps = StrictProps<BaseInputWrapperProps>;
export const InputWrapper: Strict<typeof BaseInputWrapper, InputWrapperProps> = BaseInputWrapper;
export type InputProps = StrictProps<BaseInputProps>;
export const Input = BaseInput as Strict<
  typeof BaseInput,
  InputProps,
  { Label: typeof InputLabel; Wrapper: typeof InputWrapper }
>;
export type FieldsetProps = StrictProps<BaseFieldsetProps>;
export const Fieldset: Strict<typeof BaseFieldset, FieldsetProps> = BaseFieldset;
export type NativeSelectProps = StrictProps<BaseNativeSelectProps, Framed>;
export const NativeSelect: Strict<typeof BaseNativeSelect, NativeSelectProps> = BaseNativeSelect;
export type TextareaProps = StrictProps<BaseTextareaProps, Framed>;
export const Textarea: Strict<typeof BaseTextarea, TextareaProps> = BaseTextarea;
export type ComboboxProps = StrictProps<BaseComboboxProps>;
export const Combobox = BaseCombobox as Strict<typeof BaseCombobox, ComboboxProps>;
export type SliderProps = StrictProps<BaseSliderProps, Colored>;
export const Slider: Strict<typeof BaseSlider, SliderProps> = BaseSlider;
export type RatingProps = StrictProps<BaseRatingProps>;
export const Rating: Strict<typeof BaseRating, RatingProps> = BaseRating;
export type PinInputProps = StrictProps<Omit<BasePinInputProps, "gap">, Framed>;
export const PinInput: Strict<typeof BasePinInput, PinInputProps> = BasePinInput;
export type CheckboxGroupProps<Value extends Primitive = string> = StrictProps<BaseCheckboxGroupProps<Value>>;
export const CheckboxGroup: (<Value extends Primitive = string>(props: CheckboxGroupProps<Value>) => ReactNode) &
  Members<typeof BaseCheckboxGroup, CheckboxGroupProps> = BaseCheckboxGroup;
export type RadioGroupProps<Value extends Primitive = string> = StrictProps<BaseRadioGroupProps<Value>>;
export const RadioGroup: (<Value extends Primitive = string>(props: RadioGroupProps<Value>) => ReactNode) &
  Members<typeof BaseRadioGroup, RadioGroupProps> = BaseRadioGroup;
export type SwitchGroupProps<Value extends Primitive = string> = StrictProps<BaseSwitchGroupProps<Value>>;
export const SwitchGroup: (<Value extends Primitive = string>(props: SwitchGroupProps<Value>) => ReactNode) &
  Members<typeof BaseSwitchGroup, SwitchGroupProps> = BaseSwitchGroup;
export type SegmentedControlProps<Value extends Primitive = string> = StrictProps<BaseSegmentedControlProps<Value>>;
export const SegmentedControl: (<Value extends Primitive = string>(props: SegmentedControlProps<Value>) => ReactNode) &
  Members<typeof BaseSegmentedControl, SegmentedControlProps> = BaseSegmentedControl;
export type ChipGroupProps<Multiple extends boolean = false, Value extends Primitive = string> = StrictProps<
  BaseChipGroupProps<Multiple, Value>
>;
export const ChipGroup: (<Multiple extends boolean = false, Value extends Primitive = string>(
  props: ChipGroupProps<Multiple, Value>,
) => ReactNode) &
  Members<typeof BaseChipGroup, ChipGroupProps> = BaseChipGroup;
