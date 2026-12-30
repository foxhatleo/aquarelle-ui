import { Button } from "@aquarelle-ui/react";
import { ConfirmDialog } from "@aquarelle-ui/react/feedback";

export const defaults = {
  title: "Delete observation?",
  children: "This cannot be undone.",
  confirmLabel: "Delete",
  tone: "danger" as const,
  onConfirm: () => Promise.resolve(),
};
export function Example(props: Parameters<typeof ConfirmDialog>[0] = defaults) {
  return (
    <ConfirmDialog
      renderTrigger={(trigger) => (
        <Button {...trigger} {...(props.tone === "danger" && { variant: "light", color: "danger" })}>
          {props.confirmLabel ?? defaults.confirmLabel} observation
        </Button>
      )}
      {...props}
    >
      <bdi>{props.children}</bdi>
    </ConfirmDialog>
  );
}
