import type { Meta, StoryObj } from "@storybook/react-vite";

import { day, openCalendar } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./date-field";
export default {
  title: "Components/Inputs/DateField",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "DateField",
      Example,
      description: "Enter one day by typing it or choosing it in a calendar.",
      guidance:
        "Pass the day as YYYY-MM-DD. It is a day of the calendar, so no time zone can move it. The `locale` of the provider decides the order of day, month and year. Set `min` and `max` when only some days make sense, and say which in the description.",
      tryIt:
        "Type a date, then open the calendar. Choose the year in its title to reach a day that is far away. Arrow keys move by a day, and Page Up and Page Down by a month.",
      accessibility:
        "Each part of the date is a spin button with its name, such as “Observation date day”. Alt and the down arrow open the calendar, and Escape closes it. A screen reader hears the weekday and the full date of each day, and the button repeats the date that was chosen.",
      alternatives: { DateRange: "the form needs a first and a last day" },
      related: ["DateRange", "FormSection"],
      workflow: { label: "Localized records", id: "workflows-localized-records--german" },
    },
  },
} satisfies Meta;
export const Playground = { ...story("DateField", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: day };
export const Open = { ...Playground, play: openCalendar };
export const Limits = {
  ...Open,
  args: {
    ...Playground.args,
    min: "2027-03-05",
    max: "2027-03-28",
    description: "Between 5 and 28 March 2027.",
  },
};
export const Empty = { ...Playground, args: { ...Playground.args, defaultValue: "" } };
export const Invalid = { ...Playground, args: { ...Playground.args, error: "The station was closed on this day." } };
export const Required = {
  ...Playground,
  args: { ...Playground.args, defaultValue: "", required: true, description: "The day of the first reading." },
};
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
