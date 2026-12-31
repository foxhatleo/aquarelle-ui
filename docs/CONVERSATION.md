# Building a conversation

Import `Chat` from `@aquarelle-ui/react/chat` and load `@aquarelle-ui/react/features.css` after the base stylesheet. The
Chat page under **Components** lists every prop, and
[AI conversation](../apps/storybook/src/examples/conversation.tsx) is a complete screen.

The chat never calls a model, runs a tool, uploads a file or saves a message. Your application does that, and checks
permissions on the server. Keep credentials and private instructions out of messages and settings, because the browser
holds both.

## Send and stream

Pass a `stream` that receives a question and yields its reply.

```tsx
"use client";

import { Chat, type ChatStream } from "@aquarelle-ui/react/chat";

const askModel: ChatStream = async function* ({ signal, ...request }) {
  const headers = { "Content-Type": "application/json" };
  const response = await fetch("/api/chat", { method: "POST", headers, body: JSON.stringify(request), signal });
  if (!response.ok || !response.body) throw new Error("The server answered " + response.status);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    yield value;
  }
};

export function Conversation({ id }: { id: string }) {
  return <Chat key={id} stream={askModel} />;
}
```

- **Key the chat by conversation**, and pass saved messages as `defaultMessages`. Without a new `key`, the last
  conversation stays on the screen.
- `request.messages` ends with the question. An earlier one without a reply stays in it with `interrupted: true`, so filter
  it out if your model does not accept two questions in a row.
- Anything the stream throws ends the reply as `failed`. So does a reply without content, or one that ends while a tool
  is still `pending`.
- Pass `onError(error, request)` to report failures. Without it they go to `console.error`, in production too.

Put pickers for a model or an effort in `controls`, and pass their values as `settings`. Each question keeps a copy, which
the stream receives as `request.settings`. Give fields and buttons in `controls` the size `xs`, which is the height of the
send button.

### Reason and idempotency key

`request.reason` says why the request was sent. `request.idempotencyKey` names the reply that the reader asked for.

| `reason`     | What the reader did                                         | ID of the question | Key          |
| ------------ | ----------------------------------------------------------- | ------------------ | ------------ |
| `send`       | Sent a new message                                          | New                | New          |
| `regenerate` | Asked for another reply                                     | The same           | New          |
| `edit`       | Changed a question                                          | New                | New          |
| `approval`   | Made the last choice on tools that waited                   | The same           | New          |
| `retry`      | Repeated a request that had failed or that they had stopped | The same           | The same one |

Save every finished reply under its key. Then one rule is enough: **answer a known key with the saved reply, and write a
new reply for any other key.**

- Do not save a reply that the chat shows as failed, because Retry would only bring it back. That is one without
  content, with a tool that is still `pending`, or with an `approvalId` that is blank or repeated.
- **Never look for a saved reply by the ID of the question.** When Regenerate fails, the server may only have the reply
  that the reader wanted to replace, and it belongs to the same question.
- **A failed request may never have arrived.** Its retry then brings a key that you do not know. It also brings all
  `messages`, so nothing else is missing.
- Keys come from the browser. Look one up only among the replies of the same reader.
- Store the question under its own ID, which is the same in every request about it.
- Use `reason` for what depends on the action, such as more variety for `regenerate`, or a statistic.

Three cases are less obvious.

- Sending the same question again after a failure or a stop is a `retry` too, unless the reply was going on after
  approvals.
- Retry after the reader stopped a reply that waited for approval sends `regenerate`. That reply was finished, so its
  key would only bring the same tools again.
- When Retry first asks again about approved tools, the choice sends `approval`.

A tool has a key of its own, the [`approvalId`](#ask-before-a-tool-runs).

## Message parts

Yield a string for text, or an object for anything else. Strings continue the same text.

| `type`      | Fields                                         | What readers see                                |
| ----------- | ---------------------------------------------- | ----------------------------------------------- |
| `text`      | `text`                                         | The text as it was written                      |
| `code`      | `source`, `language`, `filename`               | A code block with a copy button, in color       |
| `citation`  | `title`, `href`                                | A link to the source                            |
| `reasoning` | `text`                                         | A closed section, which is no answer by itself  |
| `file`      | `name`, `mediaType`, `href`, `id`              | A link, or an image that is already in the page |
| `tool`      | `name`, `status`, `id`, `detail`, `approvalId` | The name and status of the tool                 |
| `data-*`    | `data`, `id`                                   | Nothing, until `renderPart` draws it            |

- A later part with the same `type` and `id` replaces the earlier one. Use that to turn a `pending` tool into `success`
  or `failed`.
- Name the `language` of a `code` part, such as "tsx" or "Python". Without a known one the code has no colors, also when
  its `filename` has an extension. [Colors in code](customization.md#colors-in-code) lists the names and limits.
- The highlighter and each language load when a reply first needs them. Most are small, but Ruby takes about 189 kB.

### Allowed addresses

| Address              | Citation                 | File                                                  |
| -------------------- | ------------------------ | ----------------------------------------------------- |
| `https:` and `http:` | A link in a new tab      | A link in a new tab, also for images                  |
| `#` and an ID        | A link on this page      | A link on this page                                   |
| `data:`              | The title without a link | An image. Other types show only the name              |
| `blob:`              | The title without a link | An image if `mediaType` says so, otherwise a download |
| Anything else        | The title without a link | The name without a link                               |

- Images can be PNG, JPEG, GIF, WebP, AVIF or BMP. Those on other sites stay links, so opening a conversation contacts
  nobody.
- **A `blob:` address dies with its page.** Save a permanent address with the message.

### Draw a part yourself

`renderPart` can replace any part. Return `undefined` for the standard rendering and `false` to leave the part out.

```tsx
import { Badge } from "@aquarelle-ui/react";
import type { RenderPart } from "@aquarelle-ui/react/chat";

const renderPart: RenderPart = (part) =>
  part.type === "data-depth" ? <Badge>{String(part.data)} cm</Badge> : undefined;
```

Do not trust what a model sends. Check `data` and every address before you use them. Never open a `blob:` address as a
page, because it would run with the rights of your application.

## Attachments

Your application offers a picker, and uploads and stores the files. The chat passes on their names, IDs and addresses.
`onAttach` receives the files that people drop on the chat or paste into the message field, so give it the function that
your picker calls.

```tsx
import { Button, FileButton } from "@aquarelle-ui/react";
import { Chat, type ChatAttachment } from "@aquarelle-ui/react/chat";
import { useState } from "react";

import { askModel, upload } from "./server";

const accept = ".csv,.txt,image/*";

export function Conversation() {
  const [files, setFiles] = useState<readonly ChatAttachment[]>([]);
  async function add(added: File[]) {
    const stored = await Promise.all(added.map(upload));
    setFiles((before) => [...before, ...stored]);
  }
  const picker = (
    <FileButton
      accept={accept}
      multiple
      onPick={add}
      renderTrigger={(props) => <Button {...props}>Attach files</Button>}
    />
  );
  return (
    <Chat
      stream={askModel}
      attachments={files}
      onAttachmentsChange={setFiles}
      onAttach={add}
      accept={accept}
      controls={picker}
    />
  );
}
```

- `upload` returns `{ type: "file", id, name, mediaType, href }`. Show progress and errors beside the picker.
- The stream finds the files in `request.attachments`. If they are sent without text, `request.prompt` is blank.
- **An empty list does not mean that a file can go.** Sending empties it too, so delete a stored file only when neither
  the list nor a message refers to it.

### Dropped and pasted files

- **The whole chat takes a drop**, the transcript too, because a browser opens a file that misses its target and loses
  the page. The message box lights up. A `Composer` without a Chat takes files on itself only.
- `accept` works as in a picker. The composer names dropped files that do not match, and folders. Translate that message
  with `labels.chat.wrongType`. Check every file again in your own code.
- During a reply, new files wait for the next question.
- The chat takes nothing while `onSend` has not answered, in a disabled `fieldset`, and while the reader edits a question,
  which keeps its files. The page still stays.
- A drop moves focus to the message field. Screen readers hear each file once it is in `attachments`.
- **Always offer a picker as well.** Nobody can drag with a keyboard, and hardly with a finger.
- When the clipboard also holds text, as with cells from a spreadsheet, only the text is pasted.
- Without `onAttach`, the chat leaves drops and pastes to the browser.

See [Chat with attachments](../apps/storybook/src/components/chat-attachments.tsx) for a complete picker.

## Ask before a tool runs

Yield a tool with the status `awaiting`. The reader sees its whole `input` with **Deny** and **Approve**, and the last
choice calls the stream again with `request.approvals`.

```tsx
import type { ChatStream } from "@aquarelle-ui/react/chat";

import { propose, runOnce } from "./server";

const cleanUp: ChatStream = async function* ({ prompt, approvals, signal }) {
  if (!approvals) {
    // The server creates the ID together with the proposal.
    const { approvalId, input } = await propose(prompt, signal);
    yield { type: "tool", id: "delete", name: "Delete 6 samples", status: "awaiting", approvalId, input };
    return;
  }
  for (const { approvalId, approved, id, name, input } of approvals) {
    if (!approved) continue;
    const detail = await runOnce(approvalId, input, signal);
    yield { type: "tool", id, name, status: "success", detail };
  }
};
```

An approval in the browser proves nothing, and the same one can arrive twice. On your server:

1. **Run each `approvalId` once.** Claim the ID before you act and store the result with it. For an ID that is already
   claimed, return the stored result.
2. **Check permissions** when the approval arrives.
3. **Compare the `input`** with what the server proposed under that ID.

If the connection breaks after a tool ran, Retry asks the reader again about each approved tool that never reported back.

- Send `input` as plain JSON, because that is what the reader approves. `renderPart` cannot hide it.
- Report every approved tool as `success` or `failed` with the same `id`. One that is still `pending` at the end fails the
  reply.
- Give every proposal a new `approvalId`. A blank or repeated one fails the reply.
- Sending, editing or regenerating denies whatever still waits, and so does `onStop`.
- A saved conversation that ends with a waiting tool asks again after a reload. Save every message, because a reply that
  is being replaced can stand before the one that waits.

See [Chat with approvals](../apps/storybook/src/components/chat-approval.tsx) for two tools at once.

## Stop, retry and edit

**Stop cannot undo.** It aborts `signal`, so pass that to your network client. A tool that was approved may still have run,
and **Restore previous version** does not take it back either. Offer an undo of its own.

| What happened                                | What stays                                                                | What Retry does                                         |
| -------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| Stopped or failed before any output          | The question. It returns to the field, unless the reader has changed that | Sends the same question, files and settings             |
| Stopped or failed during a reply             | What had arrived, marked as interrupted                                   | Asks again. The old part stays until there is a new one |
| `onStop` while a tool waited                 | The tool, denied                                                          | Asks the question again                                 |
| Stopped or failed while an approved tool ran | The reply so far                                                          | Asks again about tools that never reported back         |
| An edit got no answer                        | The edited question, with **Restore previous version**                    | Asks the edited question again                          |

- **Regenerate** asks the last question again with the current `settings`. The old reply stays until the new one has
  content.
- **Edit question** gives the question a new ID and replaces the messages after it. Files and settings stay.

## Your own session

Use `useChatSession` to reach the messages outside the chat, for example to save them. `setMessages` opens another conversation without a new `key`,
and ends a running reply.

```tsx
import { Button } from "@aquarelle-ui/react";
import { Chat, useChatSession, type Message } from "@aquarelle-ui/react/chat";

import { askModel } from "./server";

export function Conversation({ saved }: { saved: readonly Message[] }) {
  const { setMessages, ...actions } = useChatSession(askModel, saved);
  return (
    <>
      <Button onClick={() => setMessages([])}>New conversation</Button>
      <Chat {...actions} />
    </>
  );
}
```

If a store of your own runs the requests, pass `session`, `onSend`, `onStop` and `onRetry` instead of `stream`.

- Publish messages and status together. Keep message IDs unique and finished messages the same objects.
- Resolve `onSend` with `true` once the server has the question, which clears the field, or `false` to return the text.
- After that, publish `streaming` with the first output, then `complete`, `stopped` or `failed`.
- Pass `onRegenerate`, `onEdit` and `onToolDecision` for the actions you support. The others show no button.
- For approvals, set the status `awaiting` and count only the first choice for each `approvalId`. Once all are made, publish
  the tools as `pending` or `denied`.

For another layout, give `Transcript` and `Composer` the same `status`, `error` and `onRetry`. If readers can edit questions
there, control `draft` and `attachments`, so that you can keep them during an edit.

### Keep a choice in view

When a preview below a choice can grow or collapse, pause following for the duration of the decision.
A capped transcript can drop old messages without losing the reader’s place while their message remains.
Use a stable React key for each conversation, especially if different conversations reuse message IDs.

```tsx
<Transcript key={conversationId} messages={messages} renderPart={renderChoice} followPaused={hasPendingChoice} />
```

The transcript can leave temporary space below the last message when the preview shrinks. Keep the choice
itself and the content above it stable. Readers can still scroll freely. **Jump to latest** goes to the end
once and keeps the pause in effect for further updates. Set `followPaused` back to `false` to release the space
and resume following. If a reader scrolled back, a request started during the pause keeps their place. Following
resumes when they return to the end or start a new request after the pause. The pause itself never moves focus.

## Labels

Translate every chat once with `labels.chat` on the provider. The `labels` of a single chat replace some of them.

```tsx
import type { AquarelleProviderProps } from "@aquarelle-ui/react";

export const labels: AquarelleProviderProps["labels"] = {
  chat: {
    send: "Envoyer",
    approveTool: (name, approve) => approve + " " + name,
    failed: (error) => (error instanceof TypeError ? "Hors ligne." : "Échec. Réessayez."),
  },
};
```

- `approveTool` and `denyTool` name the buttons for assistive technology. Include the visible word that they receive.
- `user` and `assistant` name the speakers. Set `showAuthor` to show those names to everyone.
- Code in a reply takes its words from `labels.codeBlock`.

## Performance

**Define `renderPart` and `renderMeta` outside your component**, or wrap them in `useCallback`. With a new function each time,
every message renders again for every fragment of a reply. `labels` can be written inline.

## Formatted replies

Models usually write Markdown, and Aquarelle has no parser for it. Install `react-markdown` and `remark-gfm`, and copy
`renderMarkdown` and `steady` from the tested [Formatted replies](../apps/storybook/src/examples/markdown.tsx).

```tsx
import { Chat } from "@aquarelle-ui/react/chat";

import { renderMarkdown, steady } from "./markdown";
import { askModel } from "./server";

const stream = steady(askModel);

export function Conversation() {
  return <Chat stream={stream} renderPart={renderMarkdown} />;
}
```

A model may repeat text from strangers. Keep these limits when you change the recipe.

- HTML is shown as text. Do not add a plugin such as `rehype-raw`.
- Links follow the rules for [allowed addresses](#allowed-addresses), without `data:` and `blob:`.
- An image becomes a link, because loading it can send words of the conversation to another server.

`steady` holds back Markdown that is still incomplete, so that no raw marks flash by. In very long replies, join fragments
to a few per second, because each one parses the text again.
