import { ActionIcon, Button, Checkbox, NativeSelect, Popover, Stack } from "@aquarelle-ui/react";
import {
  Chat,
  useChatSession,
  type ChatAttachment,
  type ChatStream,
  type Message,
  type RenderPart,
  type StreamRequest,
} from "@aquarelle-ui/react/chat";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { PlusIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";

// The recipe is the source of Workflows / Formatted replies.
import { renderMarkdown, steady } from "./markdown";

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

// Stands in for a server that stores uploads. The conversation holds only names, IDs and addresses.
const uploads = new Map<string, File>();
function store(file: File): ChatAttachment {
  const id = crypto.randomUUID();
  uploads.set(id, file);
  return { type: "file", id, name: file.name, mediaType: file.type, href: URL.createObjectURL(file) };
}
async function* read({ attachments = [] }: StreamRequest) {
  for (const { id, name } of attachments) {
    const size = Math.ceil((uploads.get(id)?.size ?? 0) / 1024);
    yield { type: "tool", id, name: "Received " + name, status: "success", detail: `${size} KB` } as const;
  }
}

// A server keeps this record as well. It claims the ID before the work starts, so a repeated approval gets the same
// result and the change happens once.
const changes = new Map<string, Promise<string>>();
async function exclude() {
  await wait(600);
  return "Left out Heron Point and Mill Creek.";
}
function once(approvalId: string) {
  const change = changes.get(approvalId) ?? exclude();
  changes.set(approvalId, change);
  return change;
}
async function* carryOut({ approvals = [], signal }: StreamRequest) {
  for (const { approvalId, approved, id, name } of approvals) {
    if (!approved) yield "All 18 stations stay in the comparison.";
    else {
      const detail = await once(approvalId);
      if (signal.aborted) return;
      yield { type: "tool", id, name, status: "success", detail } as const;
      yield "Replies now use the 16 deeper stations. Ask for the July summary again.";
    }
  }
}
const excluded = ({ messages }: StreamRequest) =>
  messages.some(({ parts }) =>
    parts.some((part) => part.type === "tool" && part.approvalId && part.status === "success"),
  );

async function* propose(deep: boolean) {
  if (deep) {
    yield "The two shallow stations are already left out.";
    return;
  }
  yield "The two shallowest stations warm faster than the rest. I can leave them out of every comparison.";
  yield {
    type: "tool",
    id: "exclude",
    name: "Exclude 2 stations",
    status: "awaiting",
    // Names this one change for good. A server creates the ID together with the proposal.
    approvalId: crypto.randomUUID(),
    input: { stations: ["Heron Point", "Mill Creek"], month: "2026-07" },
  } as const;
}

const sample: ChatStream = async function* (request) {
  const { prompt, signal, settings } = request;
  if (request.approvals) return yield* carryOut(request);
  yield* read(request);
  const deep = excluded(request);
  if (/exclude|leave out|without/i.test(prompt)) return yield* propose(deep);
  const brief = settings?.effort === "Low";
  const comparison = /depth|deep|shallow/i.test(prompt);
  if (!comparison && !/july|summar|warmer|temperature/i.test(prompt)) {
    yield "I can summarize July or compare shallow and deep stations. Which would you like?";
    return;
  }
  yield { type: "tool", id: "filter", name: "Checking samples", status: "pending" };
  await wait(settings?.model === "Atlas Mini" ? 300 : 600);
  if (signal.aborted) return;
  yield {
    type: "tool",
    id: "filter",
    name: `Checked ${deep ? 16 : 18} samples`,
    status: "success",
    detail: "Compared the July temperature change with the water depth at each station.",
  };
  const change = settings?.fahrenheit ? (deep ? "0.9 °F" : "1.3 °F") : deep ? "0.5 °C" : "0.7 °C";
  const summary = (deep ? "The deeper stations" : "The estuary") + " warmed by **" + change + "** in July.";
  const finding = deep ? "No single station stands out any more." : "The two shallowest stations warmed the most.";
  const sentences = comparison ? [finding, summary] : [summary, finding];
  if (!brief && !deep) sentences.push("Exclude the shallows to compare deeper stations.");
  if (settings?.effort === "High") sentences.push("Use the same stations in both months to avoid changing the sample.");
  for (const sentence of sentences) {
    await wait(300);
    if (signal.aborted) return;
    yield sentence + " ";
  }
  if (settings?.code && !brief)
    yield {
      type: "code",
      filename: "depth.ts",
      language: "TypeScript",
      source: "const deep = samples.filter(s => s.depth > 8);",
    };
  if (settings?.source)
    yield {
      type: "citation",
      title: "About water temperature (USGS)",
      href: "https://www.usgs.gov/special-topics/water-science-school/science/temperature-and-water",
    };
};
const initial: Message[] = [
  {
    id: "welcome",
    author: "assistant",
    parts: [{ type: "text", text: "I have July’s field notes from all 18 stations. Where should we start?" }],
  },
];

function Attach({ onPick }: { onPick: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <ActionIcon
        onClick={() => input.current?.click()}
        aria-label="Attach files"
        title="Attach files"
        variant="subtle"
        color="neutral"
        size="xs"
      >
        <PlusIcon weight="bold" />
      </ActionIcon>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={({ currentTarget }) => {
          onPick(Array.from(currentTarget.files ?? []));
          // Choosing the same file again counts as a change.
          currentTarget.value = "";
        }}
      />
    </>
  );
}

const defaults = { model: "Atlas", effort: "High", fahrenheit: false, source: true, code: true };
// No visible label names these choices, so the words of the option say what it sets.
const efforts = ["Low", "Medium", "High"].map((value) => ({ value, label: value + " effort" }));
// The field follows the chosen option. A browser without field-sizing keeps the width of the longest one. In an app, keep
// this rule in its stylesheet.
const fit = ".fit-choice { field-sizing: content }";
const choice = { variant: "unstyled", size: "xs", rightSectionWidth: 18, classNames: { input: "fit-choice" } } as const;

function Options({ value, change }: { value: typeof defaults; change: (value: typeof defaults) => void }) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <style href="fit-choice" precedence="low">
        {fit}
      </style>
      <NativeSelect
        {...choice}
        aria-label="Model"
        data={["Atlas", "Atlas Mini"]}
        value={value.model}
        onChange={(event) => change({ ...value, model: event.currentTarget.value })}
      />
      <NativeSelect
        {...choice}
        aria-label="Reasoning effort"
        data={efforts}
        value={value.effort}
        onChange={(event) => change({ ...value, effort: event.currentTarget.value })}
      />
      <Popover opened={opened} onChange={setOpened} returnFocus trapFocus position="top" width={230}>
        <Popover.Target>
          <ActionIcon
            onClick={() => setOpened(!opened)}
            aria-label="Customize response"
            title="Customize response"
            variant="subtle"
            color="neutral"
            size="xs"
          >
            <SlidersHorizontalIcon weight="bold" />
          </ActionIcon>
        </Popover.Target>
        <Popover.Dropdown>
          <Stack gap="sm">
            <Checkbox
              label="Use Fahrenheit"
              checked={value.fahrenheit}
              onChange={() => change({ ...value, fahrenheit: !value.fahrenheit })}
            />
            <Checkbox
              label="Include source"
              checked={value.source}
              onChange={() => change({ ...value, source: !value.source })}
            />
            <Checkbox
              label="Show filter code"
              description="Medium or high effort"
              disabled={value.effort === "Low"}
              checked={value.code && value.effort !== "Low"}
              onChange={() => change({ ...value, code: !value.code })}
            />
            <Button variant="default" size="xs" onClick={() => setOpened(false)}>
              Done
            </Button>
          </Stack>
        </Popover.Dropdown>
      </Popover>
    </>
  );
}

const suggestions = ["Summarize July", "Compare depths", "Exclude the shallows"];
const labels = { placeholder: "Ask about the field notes…" };

// This component renders for every fragment of a reply. Renderers defined outside it leave earlier messages alone.
const renderPart: RenderPart = (part, message) =>
  part.type === "code" ? <CodeBlock {...part} wrap showWrapControl={false} /> : renderMarkdown(part, message);
const stream = steady(sample);
function attribution({ author, settings }: Message) {
  if (author !== "assistant" || !settings) return null;
  return (
    <bdi>
      {settings.model}, {settings.effort} effort
    </bdi>
  );
}

export function Example() {
  const actions = useChatSession(stream, initial);
  const [settings, change] = useState(defaults);
  const [files, setFiles] = useState<readonly ChatAttachment[]>([]);
  const attach = (added: File[]) => setFiles((before) => [...before, ...added.map(store)]);
  return (
    <Chat
      {...actions}
      settings={settings}
      attachments={files}
      onAttachmentsChange={setFiles}
      onAttach={attach}
      controls={
        <>
          <Attach onPick={attach} />
          <Options value={settings} change={change} />
        </>
      }
      renderMeta={attribution}
      renderPart={renderPart}
      labels={labels}
      suggestions={suggestions}
    />
  );
}
