import { expect, within } from "storybook/test";

import type { Play } from "./interactions";

export const chooseFile: Play = async ({ canvasElement, canvas, args, userEvent }) => {
  const file = new File(["station,depth"], "survey.csv", { type: "text/csv" });
  const input = canvasElement.querySelector<HTMLInputElement>("input[type=file]")!;
  await userEvent.upload(input, file);
  await expect(args.onChange).toHaveBeenCalledWith(file);
  await expect(canvas.getByText("survey.csv")).toBeVisible();
};
export const manyFiles: Play = async ({ canvasElement, canvas, userEvent, args }) => {
  const files = ["east.csv", "west.csv"].map((name) => new File(["data"], name, { type: "text/csv" }));
  await userEvent.upload(canvasElement.querySelector<HTMLInputElement>("input[type=file]")!, files);
  await expect(args.onChange).toHaveBeenCalledWith(files);
  await userEvent.click(canvas.getByRole("button", { name: "Clear files" }));
  await expect(args.onChange).toHaveBeenLastCalledWith([]);
  await expect(canvas.queryByText(/east.csv/)).not.toBeInTheDocument();
};
/** What happens when people drag files from their system and let them go here. */
export function drop(target: Element, ...files: File[]) {
  const dataTransfer = new DataTransfer();
  for (const file of files) dataTransfer.items.add(file);
  for (const name of ["dragenter", "dragover", "drop"])
    target.dispatchEvent(new DragEvent(name, { bubbles: true, cancelable: true, dataTransfer }));
}
export const dropFile: Play = async ({ canvas, args }) => {
  const target = canvas.getByRole("button", { name: "Field notes" });
  drop(target, new File(["%PDF"], "report.pdf", { type: "application/pdf" }));
  await expect(await canvas.findByText("File type not accepted: report.pdf")).toBeVisible();
  await expect(args.onChange).not.toHaveBeenCalled();
  const file = new File(["station,depth"], "survey.csv", { type: "text/csv" });
  drop(target, file);
  await expect(await canvas.findByText("survey.csv")).toBeVisible();
  await expect(args.onChange).toHaveBeenCalledWith(file);
  await expect(canvas.queryByText(/not accepted/)).not.toBeInTheDocument();
};
export const upload: Play = async ({ canvasElement, canvas, userEvent }) => {
  await userEvent.upload(
    canvasElement.querySelector<HTMLInputElement>("input[type=file]")!,
    new File(["data"], "notes.csv", { type: "text/csv" }),
  );
  await expect(await canvas.findByText("notes.csv")).toBeVisible();
};
export const rejectUpload: Play = async ({ canvasElement, canvas, userEvent }) => {
  await userEvent.upload(
    canvasElement.querySelector<HTMLInputElement>("input[type=file]")!,
    new File(["0".repeat(1_000_001)], "survey.csv", { type: "text/csv" }),
  );
  await expect(await canvas.findByText("The file is over 1 MB. Remove it and add a smaller one.")).toBeVisible();
  await expect(canvas.getByText(/^survey\.csv: The file is over 1 MB/)).toBeInTheDocument();
  await expect(canvas.queryByRole("button", { name: /Retry/ })).not.toBeInTheDocument();
};
export const retryUpload: Play = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole("button", { name: /Retry survey.csv/ }));
  await expect(canvas.getByText("Complete")).toBeVisible();
  await userEvent.click(canvas.getByRole("button", { name: "Clear all" }));
  await expect(canvas.getByLabelText("Field notes")).toHaveFocus();
};
export const dropFiles: Play = async ({ canvasElement, canvas }) => {
  drop(
    canvasElement.querySelector("input[type=file]")!,
    new File(["data"], "march.csv", { type: "text/csv" }),
    new File(["%PDF"], "report.pdf", { type: "application/pdf" }),
  );
  const row = async (name: string) => (await canvas.findByText(name)).closest("li")!;
  await expect(within(await row("march.csv")).getByText("Complete")).toBeVisible();
  await expect(within(await row("report.pdf")).getByText("File type not accepted")).toBeVisible();
  await expect(canvas.queryByRole("button", { name: /Retry/ })).not.toBeInTheDocument();
};

export const pickFile: Play = async ({ canvasElement, canvas, args, userEvent }) => {
  const file = new File(["station,depth"], "survey.csv", { type: "text/csv" });
  const input = canvasElement.querySelector<HTMLInputElement>("input[type=file]")!;
  await expect(canvas.getByRole("button", { name: "Import notes" })).toBeEnabled();
  await userEvent.upload(input, file);
  await expect(args.onPick).toHaveBeenCalledWith(file);
  await expect(canvas.getByText("survey.csv")).toBeVisible();
  await expect(input.files).toHaveLength(0);
};
