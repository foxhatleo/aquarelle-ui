import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within, waitFor } from "storybook/test";

import { Dispatch } from "./examples/dispatch";
import { Preferences } from "./examples/preferences";
import { Workbench } from "./examples/workbench";
import { Source } from "./reference";
import { exampleSource } from "./source";

export default { title: "Workflows/Reading and review", id: "examples" } satisfies Meta;
export const Article: StoryObj = {
  render: () => (
    <div style={{ maxWidth: "var(--aq-reading-measure)", marginInline: "auto" }}>
      <Dispatch />
      <Source links code={exampleSource("dispatch")} />
    </div>
  ),
};
export const ReviewQueue: StoryObj = {
  render: () => (
    <>
      <Workbench />
      <Source links code={exampleSource("workbench")} />
    </>
  ),
};
export const ReviewWorkflow: StoryObj = {
  ...ReviewQueue,
  tags: ["!dev"],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Review Wintering birds" }));
    const panel = await within(document.body).findByRole("dialog", { name: "Wintering birds" });
    const approval = within(panel).getByRole("button", { name: "Approve" });
    await waitFor(() => expect(approval).toBeVisible());
    await userEvent.click(approval);
    await expect(canvas.getByText("Wintering birds approved.")).toBeVisible();
    await waitFor(() => expect(canvas.getByRole("button", { name: "View Wintering birds" })).toHaveFocus());
  },
};
export const NoResults: StoryObj = {
  render: () => (
    <>
      <Workbench initialSearch="Herons" />
      <Source links code={exampleSource("workbench")} />
    </>
  ),
};
export const Settings: StoryObj = {
  render: () => (
    <div className="form-example">
      <div className="plate">
        <Preferences />
      </div>
      <Source links code={exampleSource("preferences")} />
    </div>
  ),
};
export const SignIn: StoryObj = {
  render: () => (
    <div className="form-example">
      <div className="plate">
        <Preferences signIn />
      </div>
      <p className="aq-prose hint">Use a sample email and password. This preview sends neither to a server.</p>
      <Source links code={exampleSource("preferences")} />
    </div>
  ),
};
export const Validation: StoryObj = {
  ...Settings,
  tags: ["!dev"],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save preferences" }));
    const input = canvas.getByRole("textbox", { name: /Email address/ });
    await expect(input).toHaveFocus();
    await expect(input).toHaveAccessibleDescription(/Enter an email/);
  },
};
