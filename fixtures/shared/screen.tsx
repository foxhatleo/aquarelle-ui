"use client";
import {
  Button,
  FileButton,
  Stepper,
  Pagination,
  Checkbox,
  Radio,
  Switch,
  PasswordInput,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Group,
  Menu,
  Modal,
  Stack,
  TextInput,
  useAquarelle,
  useDisclosure,
  type ButtonProps,
} from "@aquarelle-ui/react";

import "@aquarelle-ui/react/features.css";

import { Chat, type RenderPart } from "@aquarelle-ui/react/chat";
import { useEffect } from "react";

export const primaryProps: ButtonProps = { variant: "filled" };

function Completed() {
  useEffect(() => {
    performance.mark("completed-turn");
  });
  return <span>Previous survey</span>;
}
const renderPart: RenderPart = (_, message) => (message.id === "previous" ? <Completed /> : undefined);
export function Screen() {
  const [opened, { open, close }] = useDisclosure(false);
  const { appearance, setAppearance, resetAppearance } = useAquarelle();
  return (
    <Stack>
      <TextInput label="Collection title" defaultValue="" error="Enter a title before saving." />
      <Group>
        <Button {...primaryProps} onClick={open}>
          Review changes
        </Button>
        <Menu>
          <Menu.Target>
            <Button variant="default">Appearance</Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item onClick={() => setAppearance("dark")}>Dark</Menu.Item>
            <Menu.Item onClick={() => setAppearance("light")}>Light</Menu.Item>
            <Menu.Item onClick={() => setAppearance("system")}>System</Menu.Item>
            <Menu.Item onClick={resetAppearance}>Reset</Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>
      <p>Preference: {appearance}</p>
      <Checkbox defaultChecked label="Notify editors" />
      <Radio defaultChecked label="Private draft" value="private" />
      <Switch defaultChecked label="Save automatically" />
      <PasswordInput label="Review password" />
      <Pagination total={3} />
      <Tabs variant="pills" defaultValue="changes">
        <TabsList aria-label="Document history">
          <TabsTab value="changes">Changes</TabsTab>
          <TabsTab value="versions">Versions</TabsTab>
        </TabsList>
        <TabsPanel value="changes">No changes since yesterday.</TabsPanel>
        <TabsPanel value="versions">Two drafts</TabsPanel>
      </Tabs>
      <Button variant="light" size="md">
        Share draft
      </Button>
      <Button variant="outline" lang="de">
        Veröffentlichungseinstellungen für alle Mitwirkenden bearbeiten
      </Button>
      <Stepper defaultActive={0}>
        <Stepper.Step label="Draft">Record drafted</Stepper.Step>
        <Stepper.Step label="Ready">Record checked</Stepper.Step>
      </Stepper>
      <Modal title="Archive entry" renderTrigger={(props) => <Button {...props}>Open archive</Button>}>
        <FileButton
          accept=".tsx"
          renderTrigger={(props) => <Button {...props}>Import file</Button>}
          onPick={(file) => performance.mark(file.name)}
        />
      </Modal>
      <Chat
        renderPart={renderPart}
        defaultMessages={[{ id: "previous", author: "assistant", parts: [{ type: "text", text: "Previous survey" }] }]}
        stream={async function* () {
          yield "Reviewed ";
          await new Promise((resolve) => setTimeout(resolve, 50));
          yield "sample";
        }}
      />
      <Button disabled>Publish</Button>
      <Modal closeButtonProps={{ size: "lg" }} opened={opened} onClose={close} title="Review collection">
        Check the title before publishing.
      </Modal>
    </Stack>
  );
}
