import type { StoryObj } from "@storybook/react-vite";
import { expect, within, waitFor } from "storybook/test";

export type Play = NonNullable<
  StoryObj<{
    onClick?: unknown;
    onChange?: unknown;
    onPick?: unknown;
    onConfirm?: { mockImplementationOnce: (impl: () => Promise<void>) => unknown };
    onQueryChange?: unknown;
    onSelectionChange?: unknown;
    onWrapChange?: unknown;
    onOptionSubmit?: unknown;
    onSend?: unknown;
    onStop?: unknown;
    onActiveChange?: unknown;
    onOpenedChange?: unknown;
  }>["play"]
>;
export const buttonPress: Play = async ({ canvas, userEvent, args }) => {
  const button = canvas.getByRole("button", { name: "Save changes" });
  button.focus();
  await userEvent.keyboard("{Enter}");
  await expect(args.onClick).toHaveBeenCalledTimes(1);
};
export const switchTab: Play = async ({ canvas, userEvent, args }) => {
  const notes = canvas.getByRole("tab", { name: "Notes" });
  notes.focus();
  await userEvent.keyboard(document.documentElement.dir === "rtl" ? "{ArrowLeft}" : "{ArrowRight}");
  await expect(canvas.getByRole("tab", { name: "Photos" })).toHaveAttribute("aria-selected", "true");
  await expect(args.onChange).toHaveBeenCalledWith("media");
};
/** A panel beside its target fades in, so nothing of it shows at first. */
const shown = (element: HTMLElement) => waitFor(() => expect(element).toBeVisible());
export const openMenu: Play = async ({ canvas, userEvent, args }) => {
  const trigger = canvas.getByRole("button", { name: "More actions" });
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  await shown(await within(document.body).findByRole("menuitem", { name: "Edit notes" }));
  await expect(args.onChange).toHaveBeenCalledWith(true);
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
};
export const confirmDeletion: Play = async ({ canvas, userEvent, args }) => {
  const trigger = canvas.getByRole("button", { name: "Delete observation" });
  await userEvent.click(trigger);
  const dialog = await within(document.body).findByRole("dialog", { name: "Delete observation?" });
  await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
  await expect(args.onConfirm).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(trigger).toHaveFocus());
};
export const failedConfirmation: Play = async ({ canvas, userEvent, args }) => {
  args.onConfirm!.mockImplementationOnce(async () => {
    throw Error("Offline");
  });
  const trigger = canvas.getByRole("button", { name: "Delete observation" });
  await userEvent.click(trigger);
  const body = within(document.body);
  await userEvent.click(await body.findByRole("button", { name: "Delete" }));
  await expect(await body.findByRole("alert")).toHaveTextContent("This didn't finish");
  await userEvent.click(body.getByRole("button", { name: "Delete" }));
  await expect(args.onConfirm).toHaveBeenCalledTimes(2);
  await waitFor(() => expect(trigger).toHaveFocus());
};
export const sortTable: Play = async ({ canvas, userEvent, args }) => {
  canvas.getByRole("button", { name: "Depth" }).focus();
  await userEvent.keyboard("{Enter}");
  await waitFor(() =>
    expect(canvas.getByRole("columnheader", { name: "Depth" })).toHaveAttribute("aria-sort", "ascending"),
  );
  await expect(args.onQueryChange).toHaveBeenCalledWith({
    search: "",
    page: 1,
    sort: { id: "depth", direction: "ascending" },
  });
  const selection = canvas.getByRole("checkbox", { name: "Select East Pier" });
  selection.focus();
  await userEvent.keyboard(" ");
  await waitFor(() => expect(selection).toBeChecked());
  await expect(args.onSelectionChange).toHaveBeenCalledWith(["east"]);
};
export const activate: Play = async ({ canvasElement, userEvent, args }) => {
  const target = canvasElement.querySelector<HTMLElement>("a,button")!;
  target.focus();
  await userEvent.keyboard("{Enter}");
  await expect(args.onClick).toHaveBeenCalled();
};
export const bookmark: Play = async ({ canvas, userEvent }) => {
  const button = canvas.getByRole("button", { name: "Bookmark" });
  await userEvent.click(button);
  await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "true"));
  await userEvent.click(button);
};
export const skip: Play = async ({ canvas, userEvent }) => {
  const link = canvas.getByRole("link", { name: "Skip to report" });
  link.focus();
  await userEvent.keyboard("{Enter}");
  await waitFor(() => expect(canvas.getByRole("heading")).toHaveFocus());
};
export const expandReport: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole("button", { name: "Read full report" }));
  await expect(canvas.getByRole("button", { name: "Collapse report" })).toBeVisible();
};
export const countFiles: Play = async ({ canvas, userEvent }) => {
  const progress = canvas.getByRole("progressbar", { name: "Import progress" });
  await expect(progress).not.toHaveAttribute("aria-valuenow");
  await userEvent.click(canvas.getByRole("button", { name: "Count the files" }));
  await expect(progress).toHaveAttribute("aria-valuenow", "62");
};
export const accordion: Play = async ({ canvas, userEvent, args }) => {
  const button = canvas.getByRole("button", { name: "Date" });
  await userEvent.click(button);
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(args.onChange).toHaveBeenCalledWith("date");
};
export const resize: Play = async ({ canvas, userEvent }) => {
  const separator = canvas.getByRole("separator", { hidden: true });
  if (!separator.getClientRects().length) {
    await expect(canvas.getByText("Stations")).toBeVisible();
    return;
  }
  separator.focus();
  await userEvent.keyboard("{End}");
  await expect(separator).toHaveAttribute("aria-valuenow", separator.getAttribute("aria-valuemax")!);
};
export const disclose: Play = async ({ canvas, userEvent }) => {
  const toggle = canvas.getByRole("button");
  await userEvent.click(toggle);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
};
export const search: Play = async ({ canvas, userEvent }) => {
  const input = canvas.getByRole("searchbox");
  await userEvent.type(input, "Jetty");
  await expect(input).toHaveValue("Jetty");
};
export const dismiss: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole("button", { name: "Dismiss warning" }));
  await expect(canvas.queryByText("Check the station code")).not.toBeInTheDocument();
};
export const clearNotice: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole("button", { name: /^Dismiss/ }));
  await expect(canvas.getByRole("list")).toHaveFocus();
};
function field(root: HTMLElement) {
  return root.querySelector<HTMLInputElement>("input:not([type=hidden]),textarea")!;
}
export const chooseNative: Play = async ({ canvas, userEvent, args }) => {
  const list = canvas.getByRole("combobox", { name: "Station" });
  await userEvent.selectOptions(list, "East Pier");
  await expect(list).toHaveValue("East Pier");
  await expect(args.onChange).toHaveBeenCalledTimes(1);
};
async function openStations(root: HTMLElement, userEvent: Parameters<Play>[0]["userEvent"]) {
  const target = within(root).getByRole("combobox", { name: "Station" });
  await userEvent.click(target);
  const query = await within(document.body).findByRole("combobox", { name: "Find a station" });
  await waitFor(() => expect(query).toHaveFocus());
  return { target, query };
}
export const filterStations: Play = async ({ canvasElement, userEvent, args }) => {
  const { target, query } = await openStations(canvasElement, userEvent);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect(query).toHaveAttribute("aria-activedescendant", expect.stringMatching(/./));
  // The highlight is on the second station. Filtering clears it, so Enter has nothing to choose.
  await userEvent.keyboard("bank{Enter}");
  await expect(query).toHaveAttribute("aria-activedescendant", "");
  await expect(args.onOptionSubmit).not.toHaveBeenCalled();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect(args.onOptionSubmit).toHaveBeenCalledWith("South Bank", expect.anything());
  await waitFor(() => expect(target).toHaveFocus());
  await expect(target).toHaveTextContent("South Bank");
};
export const noStation: Play = async ({ canvasElement, userEvent }) => {
  await openStations(canvasElement, userEvent);
  await userEvent.keyboard("Unknown");
  await expect(await within(document.body).findByRole("option", { name: "No matching station" })).toBeVisible();
};
export const closeListOnly: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole("button", { name: "Edit reading" }));
  const dialog = await within(document.body).findByRole("dialog", { name: "Edit reading" });
  const { target, query } = await openStations(dialog, userEvent);
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(target).toHaveFocus());
  await expect(query).not.toBeVisible();
  await expect(dialog).toBeVisible();
};
export const typeField: Play = async ({ canvasElement, userEvent, args }) => {
  const input = field(canvasElement);
  const value = input.placeholder === "Choose a color" ? "#5599aa" : "North";
  await userEvent.type(input, value);
  await expect(input).toHaveValue(value);
  await expect(args.onChange).toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
};
export const openColors: Play = async ({ canvasElement, userEvent }) => {
  await userEvent.click(field(canvasElement));
  const body = within(document.body);
  await userEvent.click(await body.findByRole("button", { name: "Open color picker" }));
  // The small picker has an area of the same name.
  const dialog = within(await body.findByRole("dialog", { name: "Color picker" }));
  const area = dialog.getByRole("slider", { name: "Saturation and brightness" });
  await waitFor(() => expect(area).toHaveFocus());
};
export const mixColor: Play = async (context) => {
  await typeField(context);
  await openColors(context);
  const { canvasElement, userEvent, args } = context;
  const body = within(document.body);
  const red = body.getByRole("spinbutton", { name: "Red" });
  await userEvent.clear(red);
  await userEvent.type(red, "200");
  await expect(args.onChange).toHaveBeenLastCalledWith("#5599aa");
  await userEvent.click(body.getByRole("button", { name: "Use color" }));
  await expect(args.onChange).toHaveBeenLastCalledWith("#c899aa");
  await waitFor(() => expect(field(canvasElement)).toHaveFocus());
};
export const numberEntry: Play = async ({ canvasElement, userEvent, args }) => {
  const input = field(canvasElement);
  await userEvent.clear(input);
  await userEvent.type(input, "42");
  await expect(args.onChange).toHaveBeenCalledWith(42);
};
async function selectNorth(userEvent: Parameters<Play>[0]["userEvent"], root: HTMLElement) {
  field(root).focus();
  await userEvent.keyboard("{ArrowDown}");
  await userEvent.click(await within(document.body).findByRole("option", { name: "North Jetty" }));
  await userEvent.keyboard("{Escape}");
}
export const chooseStation: Play = async ({ canvasElement, userEvent, args }) => {
  await selectNorth(userEvent, canvasElement);
  await expect(args.onChange).toHaveBeenCalledWith("North Jetty", expect.anything());
};
export const chooseMany: Play = async ({ canvasElement, userEvent, args }) => {
  await selectNorth(userEvent, canvasElement);
  await expect(args.onChange).toHaveBeenCalledWith(["East Pier", "North Jetty"]);
};
export const tag: Play = async ({ canvasElement, userEvent, args }) => {
  await userEvent.type(field(canvasElement), "Coral{Enter}");
  await expect(args.onChange).toHaveBeenCalledWith(["Kelp", "Coral"]);
};
export const slide: Play = async ({ canvas, userEvent, args }) => {
  const thumb = canvas.getAllByRole("slider")[0]!;
  const value = Number(thumb.getAttribute("aria-valuenow"));
  thumb.focus();
  await userEvent.keyboard("{ArrowUp}");
  await expect(thumb).toHaveAttribute("aria-valuenow", String(value + 1));
  await expect(args.onChange).toHaveBeenCalled();
};
export const segment: Play = async ({ canvas, userEvent, args }) => {
  await userEvent.click(canvas.getByText("List"));
  await expect(args.onChange).toHaveBeenCalledWith("List");
};
export const showPassword: Play = async ({ canvasElement, canvas, userEvent }) => {
  const input = field(canvasElement);
  await expect(input).toHaveAttribute("type", "password");
  await userEvent.click(canvas.getByRole("button"));
  await expect(input).toHaveAttribute("type", "text");
};
export const pin: Play = async ({ canvasElement, userEvent, args }) => {
  await userEvent.type(field(canvasElement), "2741");
  await expect(args.onChange).toHaveBeenCalledWith("2741");
};
export const rate: Play = async ({ canvas, userEvent, args }) => {
  const input = canvas.getByRole("radio", { name: "4 out of 5" });
  input.focus();
  await userEvent.keyboard(" ");
  await expect(args.onChange).toHaveBeenCalledWith(4);
};
export const toggleChoice: Play = async ({ canvasElement, userEvent, args }) => {
  const input = field(canvasElement);
  const checked = input.checked;
  input.focus();
  await userEvent.keyboard(" ");
  await expect(input.checked).toBe(!checked);
  await expect(args.onChange).toHaveBeenCalled();
};
export const groupChoice: Play = async ({ canvasElement, userEvent, args }) => {
  const input = canvasElement.querySelectorAll("input")[1]!;
  await userEvent.click(input);
  await expect(input).toBeChecked();
  await expect(args.onChange).toHaveBeenCalled();
};
export const dates: Play = async ({ canvasElement, userEvent, args }) => {
  await userEvent.clear(field(canvasElement));
  await expect(args.onChange).toHaveBeenCalledWith({ start: "", end: "2027-03-15" });
};
export const day: Play = async ({ canvasElement, userEvent, args }) => {
  const [month] = canvasElement.querySelectorAll("input");
  await userEvent.click(month!);
  await userEvent.keyboard("4152028");
  await expect(args.onChange).toHaveBeenCalledWith("2028-04-15");
};
export const openCalendar: Play = async ({ canvasElement, userEvent }) => {
  await userEvent.click(canvasElement.querySelector<HTMLElement>(".aq-date-box button")!);
  // The panel is at the end of the page, and its chosen day takes the focus.
  await waitFor(() => expect(document.activeElement).toHaveAttribute("aria-selected", "true"));
};
export const asyncChoice: Play = async ({ canvas, userEvent, args }) => {
  await userEvent.type(canvas.getByLabelText("Find a station"), "North");
  await userEvent.click(await canvas.findByRole("radio", { name: "North Jetty" }));
  await expect(args.onChange).toHaveBeenCalledWith("North Jetty");
};
export const errorLink: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole("link"));
  await expect(canvas.getByLabelText("Station name")).toHaveFocus();
};
export const save: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
  await expect(canvas.getByText("Changes saved")).toBeVisible();
};
export const pendingSave: Play = async ({ canvas, userEvent }) => {
  const button = canvas.getByRole("button", { name: "Save changes" });
  await expect(button).toHaveAttribute("aria-busy", "true");
  await userEvent.type(canvas.getByLabelText("Station"), " 2");
  await userEvent.click(button);
  await expect(canvas.getByText("Saving…")).toBeVisible();
  await expect(button).toHaveAttribute("aria-disabled", "true");
};
export const wrapLines: Play = async ({ canvas, userEvent, args }) => {
  const button = canvas.getByRole("button", { name: "Wrap lines" });
  await userEvent.click(button);
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(args.onWrapChange).toHaveBeenCalledWith(true);
};
export const switchFile: Play = async ({ canvas, userEvent, args }) => {
  await userEvent.click(canvas.getByRole("tab", { name: "survey.csv" }));
  await expect(args.onChange).toHaveBeenCalledWith("survey.csv");
  await expect(canvas.getByRole("tabpanel")).toHaveTextContent("East Pier");
};
export const compose: Play = async ({ canvas, userEvent, args }) => {
  await userEvent.type(canvas.getByLabelText("Message"), "Compare{Enter}");
  await expect(args.onSend).toHaveBeenCalledWith("Compare");
};
export const stopRequest: Play = async ({ canvas, userEvent, args }) => {
  const message = canvas.getByLabelText("Message");
  await userEvent.type(message, "{Enter}");
  await expect(await canvas.findByText("Sending…")).toBeVisible();
  await expect(message).toHaveAttribute("readonly");
  await userEvent.click(canvas.getByRole("button", { name: "Stop" }));
  await expect(args.onStop).toHaveBeenCalledOnce();
  await expect(message).not.toHaveAttribute("readonly");
};
export const conversation: Play = async ({ canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText("Message"), "Compare{Enter}");
  await expect(await canvas.findByText(/12 cm deeper/)).toBeVisible();
};
export const burger: Play = async ({ canvas, userEvent, args }) => {
  const button = canvas.getByRole("button", { name: "Survey navigation" });
  await userEvent.click(button);
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(args.onOpenedChange).toHaveBeenCalledWith(true);
};
export const command: Play = async ({ canvas, userEvent }) => {
  const trigger = canvas.getByRole("button");
  await userEvent.click(trigger);
  const commandInput = await within(document.body).findByRole("combobox");
  await userEvent.type(commandInput, "share{Enter}");
  await waitFor(() => expect(trigger).toHaveFocus());
  await expect(canvas.getByText("Share notes")).toBeVisible();
};
export const step: Play = async ({ canvas, userEvent, args }) => {
  await userEvent.click(canvas.getByText("Collect"));
  await expect(args.onActiveChange).toHaveBeenCalledWith(0);
  await expect(canvas.getByText("Enter station details")).toBeVisible();
};
export const paginate: Play = async ({ canvas, userEvent, args }) => {
  await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
  await expect(args.onChange).toHaveBeenCalledWith(3);
};
export const dialog: Play = async ({ canvas, userEvent, args }) => {
  const trigger = canvas.getByRole("button");
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  await expect(await within(document.body).findByRole("dialog", { name: /Review import|Filters/ })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
  await expect(args.onOpenedChange).toHaveBeenCalledWith(false);
};
export const popover: Play = async ({ canvas, userEvent, args }) => {
  const trigger = canvas.getByRole("button");
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  await shown(await within(document.body).findByText("Sampled twice a day."));
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(false));
};
export const hover: Play = async ({ canvas, userEvent }) => {
  const link = canvas.getByRole("link");
  await userEvent.hover(link);
  await shown(await within(document.body).findByText("Sampled twice a day."));
  await userEvent.unhover(link);
};
export const hint: Play = async ({ canvas, userEvent }) => {
  const button = canvas.getByRole("button");
  await userEvent.hover(button);
  await expect(await within(document.body).findByRole("tooltip")).toHaveTextContent("Add station");
  await userEvent.unhover(button);
};

export const cancelDeletion: Play = async ({ canvas, userEvent, args }) => {
  const trigger = canvas.getByRole("button", { name: "Delete observation" });
  await userEvent.click(trigger);
  const cancel = await within(document.body).findByRole("button", { name: "Cancel" });
  await waitFor(() => expect(cancel).toHaveFocus());
  await userEvent.keyboard("{Enter}");
  await waitFor(() => expect(trigger).toHaveFocus());
  await expect(args.onConfirm).not.toHaveBeenCalled();
};
export const pendingDeletion: Play = async ({ canvas, userEvent, args }) => {
  const operation = Promise.withResolvers<void>();
  args.onConfirm!.mockImplementationOnce(() => operation.promise);
  const trigger = canvas.getByRole("button", { name: "Delete observation" });
  await userEvent.click(trigger);
  const button = await within(document.body).findByRole("button", { name: "Delete" });
  try {
    await userEvent.click(button);
    await userEvent.keyboard("{Escape}");
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button).toBeVisible();
  } finally {
    operation.resolve();
  }
  await waitFor(() => expect(trigger).toHaveFocus());
};
export const activateItem: Play = async ({ canvas, userEvent, args }) => {
  const trigger = canvas.getByRole("button");
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  const item = await within(document.body).findByRole("menuitem", { name: "Edit notes" });
  item.focus();
  await userEvent.keyboard("{Enter}");
  await expect(args.onChange).toHaveBeenLastCalledWith(false);
  await waitFor(() => expect(trigger).toHaveFocus());
};
export const noMatch: Play = async ({ canvasElement, userEvent }) => {
  await userEvent.type(field(canvasElement), "Unknown");
  const result = await within(document.body).findByRole("option", { name: "No matching station" });
  await expect(result).toBeVisible();
  await expect(result).toHaveAttribute("aria-disabled", "true");
};

export const awaitReply: Play = async ({ canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText("Message"), "{Enter}");
  await expect(await canvas.findByText("Waiting for a reply…", { selector: "p *" })).toBeVisible();
};

export const stopConversation: Play = async ({ canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText("Message"), "Wait for details{Enter}");
  await userEvent.click(await canvas.findByRole("button", { name: "Stop" }));
  await expect(await canvas.findByText("Stopped", { selector: ".aq-outcome *" })).toBeVisible();
  await expect(canvas.getByLabelText("Message")).toHaveFocus();
};

export const retryConversation: Play = async ({ canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText("Message"), "Compare depths{Enter}");
  await userEvent.click(await canvas.findByRole("button", { name: "Retry" }));
  await expect(await canvas.findByText(/12 cm deeper/)).toBeVisible();
  await expect(canvas.getByLabelText("Message")).toHaveFocus();
};
export const retryChoice: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole("button", { name: "Retry" }));
  await expect(await canvas.findByRole("radio", { name: "North Jetty" })).toBeVisible();
  await expect(canvas.getByLabelText("Find a station")).toHaveFocus();
};
