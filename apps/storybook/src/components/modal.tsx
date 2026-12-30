import { Button, Modal, Stack } from "@aquarelle-ui/react";
import { Disclosure } from "@aquarelle-ui/react/motion";

export const defaults = {
  title: "Review import",
  children: "18 records are ready for review.",
};
export function Example(props: Parameters<typeof Modal>[0] = defaults) {
  return (
    <Modal renderTrigger={(trigger) => <Button {...trigger}>Review import</Button>} {...props}>
      <Stack>
        <div>
          <bdi>{props.children}</bdi>
        </div>
        <Disclosure label="Review summary">
          <bdi>16 new observations, 2 updates and no conflicts.</bdi>
        </Disclosure>
      </Stack>
    </Modal>
  );
}
