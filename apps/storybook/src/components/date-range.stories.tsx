import type { AquarelleProviderProps } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { dates, openCalendar } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { LocalizedProvider } from "../examples/localized";
import { copy, type Language } from "../examples/localized-copy";
import { Example, defaults } from "./date-range";
export default {
  title: "Components/Inputs/DateRange",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "DateRange",
      Example,
      description: "Collect the first and last dates of an interval.",
      guidance:
        "Pass both days as YYYY-MM-DD. Tie a validation message to the boundary that needs correction with `errorField`. Set `min` and `max` for limits that apply to both dates. A start after the end is accepted, because people move a period by its start first, and the end then asks to follow.",
      tryIt:
        "Open the calendar and choose the first day, then the last. The days between are filled while you point at them. Both dates can also be typed.",
      accessibility:
        "The parts are named after their date, such as “From day”, and `labels` replaces these words. Alt and the down arrow open the calendar at the date with the focus, and Escape closes it without a change.",
      alternatives: { DateField: "the form needs a single date" },
      related: ["DateField", "FormSection"],
      workflow: { label: "Localized records", id: "workflows-localized-records--german" },
    },
  },
} satisfies Meta;
export const Playground = { ...story("DateRange", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: dates };
export const Open = { ...Playground, play: openCalendar };
export const Invalid = {
  ...Playground,
  args: {
    ...Playground.args,
    defaultValue: { start: "2027-03-15", end: "2027-03-13" },
    errorField: "end",
    error: "Choose an end date after the start.",
  },
};
export const Limits = { ...Open, args: { ...Playground.args, min: "2027-03-01", max: "2027-04-30" } };
export const Required = {
  ...Playground,
  args: {
    ...Playground.args,
    defaultValue: { start: "", end: "" },
    required: true,
    description: "Include travel days.",
  },
};
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };

const localized = (language: Language, label: string): StoryObj => ({
  ...Open,
  args: { ...Playground.args, label },
  parameters: {
    lang: copy[language].locale,
    provider: (props: AquarelleProviderProps) => <LocalizedProvider language={language} {...props} />,
  },
});
export const German = localized("german", "Messzeitraum");
export const Arabic = localized("arabic", "فترة القياس");
export const Japanese = localized("japanese", "測定期間");
