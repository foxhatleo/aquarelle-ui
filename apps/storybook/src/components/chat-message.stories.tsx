import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./chat-message";

export default {
  title: "Components/Conversation/ChatMessage",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ChatMessage",
      Example,
      description: "Render one author and a sequence of message parts.",
      guidance:
        "Set `showAuthor` for visible speaker names, `labels` to change them, and `renderMeta` to name the model that your server reports. Customize parts with `renderPart`. Return undefined to use the default, or false to omit one. If that hides a failure, say so in another way. Parts of type `data-*` are your own and show nothing until `renderPart` draws them. Keep untrusted text as text.",
      alternatives: { Transcript: "you have the whole conversation" },
      related: ["Transcript", "CodeBlock"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ChatMessage", Example, defaults, []) } satisfies StoryObj;
export const Tool = {
  ...Playground,
  args: {
    ...Playground.args,
    message: {
      id: "tool",
      author: "assistant",
      parts: [{ type: "tool", name: "Checking stations", status: "pending" }],
    },
  },
};
/** Every state of a tool keeps the height of its row, so the text below stays in place when it completes. */
export const ToolOutcomes = {
  ...Playground,
  args: {
    ...Playground.args,
    message: {
      id: "tools",
      author: "assistant",
      parts: [
        { type: "tool", id: "a", name: "Checked 18 samples", status: "success", detail: "Compared July with June." },
        { type: "tool", id: "b", name: "Read archive", status: "failed", detail: "Archive timed out after 30 s." },
        { type: "tool", id: "c", name: "Checking depths", status: "stopped" },
        { type: "tool", id: "d", name: "Checking stations", status: "pending" },
      ],
    },
  },
};
export const Citation = {
  ...Playground,
  args: {
    ...Playground.args,
    message: {
      id: "citation",
      author: "assistant",
      parts: [
        { type: "text", text: "Shallow water warms faster than deep water." },
        {
          type: "citation",
          title: "About water temperature",
          href: "https://www.usgs.gov/special-topics/water-science-school/science/temperature-and-water",
        },
      ],
    },
  },
};
/** What the model thought is closed until the reader asks for it. */
export const Reasoning = {
  ...Playground,
  args: {
    ...Playground.args,
    message: {
      id: "reasoning",
      author: "assistant",
      parts: [
        {
          type: "reasoning",
          text: "Both stations were measured at low tide, so their depths can be compared without a correction.",
        },
        { type: "text", text: "South Pier is 12 cm deeper than North Jetty." },
      ],
    },
  },
};
// A sketch of the shore, small enough to keep in the page.
const sketch =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQAgMAAADjM5anAAAADFBMVEXz7uS+1thcj5bWlmCmNFOfAAABIElEQVR42u2SsW0DMQxFaQSuXd08uRFcmC48gvbJCFeY02UAA8opEiVSYkEDhyCF2PHz8ZOEBDBjxjtxiS8f+Bmji/uIMX4fCl528OVc0bfkBI8B3S9z/Kdw/0f/D/+ngYirqXbKgqOWVa2cEodXMFTD0DEmG/aWp7G5GJpqf1yOdVSlcq7gbVRNQyWzch1O0eewCjieoiyXCq7GZBxVqIufFTioUJsRLUsU4M0wHNX6rxAtS1Qg9ifXw5cOTEH0lNSdaJN5YDCQruwpfck+qAZ7tMIjpWJEYDD8gpsyFJa7D8gCKUPRGBgshWoRukZisOi81Z3zrQ0AVSiWoeZtMdCFpxpQGh8MNsNcaX25kRgUXKrIvrRlvhTIGROc4B+AP9MtL380zc8bAAAAAElFTkSuQmCC";
/** An image that is part of the page is shown. A file on another site is a link, so nothing loads from there. */
export const Files = {
  ...Playground,
  args: {
    ...Playground.args,
    message: {
      id: "files",
      author: "assistant",
      parts: [
        { type: "text", text: "Here are the July measurements and a sketch of the shore." },
        { type: "file", name: "july-depths.csv", mediaType: "text/csv", href: "https://example.org/july-depths.csv" },
        { type: "file", name: "Sketch of the shore at low tide", mediaType: "image/png", href: sketch },
      ],
    },
  },
};
