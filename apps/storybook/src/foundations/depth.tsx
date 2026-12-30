import { Button, Drawer, Modal, Stack, Text } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { zIndex } from "@aquarelle-ui/tokens";

import { pageUrl } from "../catalog/links";
import { scales } from "../catalog/token-roles";
import { Chapter, PageLink } from "../reference";

const header = `.report-header {
  position: sticky;
  inset-block-start: 0;
  z-index: var(--aq-z-app);
  background: var(--aq-surface-raised);
}`;

function DialogStack() {
  return (
    <Drawer title="Drawer" renderTrigger={(trigger) => <Button {...trigger}>Open drawer</Button>}>
      <Stack align="start" gap="sm">
        <Text>This drawer starts at {zIndex.modal}. Open a dialog above it.</Text>
        <Modal title="Modal" renderTrigger={(trigger) => <Button {...trigger}>Open dialog</Button>}>
          <Text>This dialog sits at {zIndex.modal + zIndex.step}. Press Escape to return to the drawer.</Text>
        </Modal>
      </Stack>
    </Drawer>
  );
}

export function Depth() {
  return (
    <Chapter
      section="Foundations"
      title="Depth and z-index"
      description="Give a custom element the lowest layer that clears its neighbors. A shadow suggests depth. The stacking order decides what covers what."
    >
      <article className="aq-prose">
        <h2>Default layers</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">z-index</th>
              <th scope="col">CSS variable and use</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(zIndex).map(([name, value]) =>
              name === "step" ? null : (
                <tr key={name}>
                  <th scope="row">{value}</th>
                  <td>
                    <code dir="ltr">--aq-z-{name}</code>
                    <br />
                    <bdi>{scales.z!.uses[name]}</bdi>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
        <h2>Place your own UI</h2>
        <p>
          Leave ordinary content at <code>auto</code>. For a badge over an image, put <code>isolation: isolate</code> on
          their wrapper and <code>z-index: 1</code> on the positioned badge. The sticky actions in DataTable and the
          divider preview in SplitView also use 1.
        </p>
        <p>
          Use the app layer for a sticky header that should stay below dialogs. In React, import <code>zIndex</code>{" "}
          from <code>@aquarelle-ui/tokens</code> and use <code>{"style={{ zIndex: zIndex.app }}"}</code> on the
          positioned element.
        </p>
        <CodeBlock language="CSS" source={header} wrap showWrapControl={false} />
        <p>
          A child can only compete within its stacking context. A dialog header at 1000 still sits inside its dialog at{" "}
          {zIndex.modal}. If an ancestor clips your floating panel or traps it below a sibling, render it through{" "}
          <PageLink href={pageUrl("Portal")}>Portal</PageLink> outside that ancestor.
        </p>
        <h2>Stack dialogs</h2>
        <p>
          Open the drawer, then the dialog. Each new dialog starts at least <code>--aq-z-step</code> ({zIndex.step})
          above the previous one. Escape closes the top one first.
        </p>
        <DialogStack />
        <p>
          To raise a dialog, pass a numeric minimum such as <code>{"zIndex={zIndex.modal + zIndex.step}"}</code>.
          Aquarelle compares numbers when stacking dialogs and keeping floating notices above them. Changing a CSS
          variable alone leaves that calculation unchanged.
        </p>
        <p>
          Keep a LoadingOverlay inside a positioned, isolated container to cover only that panel. Inline notices stay in
          the page flow. A floating queue starts at {zIndex.overlay} and rises above higher dialogs.
        </p>
      </article>
    </Chapter>
  );
}
