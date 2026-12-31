import { Anchor, Table } from "@aquarelle-ui/react";
import { Fragment, use } from "react";

import { pageUrl, withGlobals } from "./links";
import { Settings } from "./settings";

const decisions = {
  input: [
    ["Choose one value from a list that you know", ["Select"]],
    ["Switch between a few views or modes", ["SegmentedControl"]],
    ["Choose one of a few options that need reading", ["RadioGroup"]],
    ["Choose one value that your server has to find", ["AsyncChoice"]],
    ["Choose several values from a list", ["MultiSelect", "CheckboxGroup"]],
    ["Enter any text, with familiar values suggested", ["Autocomplete"]],
    ["Enter several values that are not in a list", ["TagsInput"]],
    ["Filter by a few tags", ["ChipGroup"]],
    ["Enter a day, or the first and last day of a period", ["DateField", "DateRange"]],
    ["Use files as soon as people choose them", ["FileButton"]],
    ["Review a file before sending a form", ["FileInput"]],
    ["Track a file transfer", ["UploadQueue"]],
    ["Agree to one thing before a form is sent", ["Checkbox"]],
    ["Turn a setting on or off at once", ["Switch"]],
  ],
  feedback: [
    ["Explain a problem where it happened, and what to do", ["Alert"]],
    ["Report the result of an action, then make room", ["NotificationQueue"]],
    ["Show the state of one record", ["StatusIndicator"]],
    ["Name a category that does not change", ["Badge"]],
    ["Keep a note in the flow of an article", ["Callout"]],
    ["Show how much of the work is done", ["Progress"]],
    ["Show in a line or a card that a task goes on before its length is known", ["Progress"]],
    ["Show in a small spot that something is going on", ["Loader"]],
    ["Hold the place of content on its way", ["Skeleton"]],
    ["Offer a first step when there is nothing to show", ["EmptyState"]],
  ],
  overlay: [
    ["Finish a task before going on", ["Modal"]],
    ["Confirm an action that loses something", ["ConfirmDialog"]],
    ["Keep filters or details beside the page", ["Drawer"]],
    ["Choose one of several actions", ["Menu"]],
    ["Read or edit a few details beside a button", ["Popover"]],
    ["Preview the page behind a link", ["HoverCard"]],
    ["Explain a control in a few words", ["Tooltip"]],
  ],
} satisfies Record<string, [string, string[]][]>;

/** Which component to use for what, ahead of the examples. */
export function Decisions({ of }: { of: keyof typeof decisions }) {
  const globals = use(Settings);
  return (
    <Table mb="lg">
      <Table.Thead>
        <Table.Tr>
          <Table.Th scope="col">Task</Table.Th>
          <Table.Th scope="col">Component</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {decisions[of].map(([need, names]) => (
          <Table.Tr key={need}>
            <Table.Td>{need}</Table.Td>
            <Table.Td>
              {names.map((name, index) => (
                <Fragment key={name}>
                  {index > 0 && " or "}
                  <Anchor inherit target="_top" href={withGlobals(pageUrl(name), globals)}>
                    {name}
                  </Anchor>
                </Fragment>
              ))}
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
