import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Composer, type ChatStream } from "../src/chat/index.js";
import { render } from "./render.js";

async function ask() {
  await userEvent.fill(page.getByRole("textbox"), "Compare stations");
  await userEvent.keyboard("{Enter}");
}
const explain = (error: unknown) =>
  error instanceof Error && error.message === "429" ? "Too many questions. Wait a minute." : "Something went wrong.";

test("a failed label can explain the error that the application was told about", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => log.mockRestore());
  const onError = vi.fn<(error: unknown) => void>();
  const limited: ChatStream = () => {
    throw new Error("429");
  };
  await render(<Chat stream={limited} onError={onError} labels={{ failed: explain }} />);
  await ask();
  await expect.element(page.getByText("Too many questions. Wait a minute.").first()).toBeVisible();
  await expect.element(page.getByRole("status")).toHaveTextContent("Too many questions. Wait a minute.");
  expect(onError).toHaveBeenCalledTimes(1);
  expect(log).not.toHaveBeenCalled();
});

test("a failed label still has words when a send is refused without an error", async () => {
  await render(
    <Composer status="idle" onSend={() => false} onStop={() => {}} onRetry={() => {}} labels={{ failed: explain }} />,
  );
  await ask();
  await expect.element(page.getByText("Something went wrong.")).toBeVisible();
});
