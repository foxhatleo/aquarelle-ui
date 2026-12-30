"use client";
import { Input, TextInput } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { useId, useRef, useState, type ReactNode } from "react";

import { Button } from "../state/actions.js";
import { editedValue, useEarlyInput } from "../state/hydration.js";
import { useControllable, type Ownership } from "../state/model.js";
import { headedBy, rootProps, splitAria, type RootProps } from "../state/root.js";
import { ChoiceList } from "./choice-list.js";
import { useChoices, useSelection } from "./choice-query.js";
import { idList, useConstraint } from "./constraint.js";
import { useFormLabels, type ChoiceLabels } from "./labels.js";
import { useFormReset } from "./reset.js";
import { useRetainedFocus } from "./retained-focus.js";

export interface Choice {
  /** What a form submits. */
  value: string;
  /** What people read. */
  label: string;
}
/** Root attributes go to the outer group, apart from `id`. */
export type AsyncChoiceProps = Ownership<string | null, "value", "defaultValue"> &
  Ownership<string, "query", "defaultQuery"> & {
    /** The value of the choice, when the application owns it. Null means that nothing is chosen. */
    value?: string | null | undefined;
    /**
     * The choice to start from, and to return to when the form is reset.
     * @default null
     */
    defaultValue?: string | null | undefined;
    /** The search term, when the application owns it. */
    query?: string | undefined;
    /**
     * The search term to start from, and to return to when the form is reset.
     * @default ""
     */
    defaultQuery?: string | undefined;
    /** The name of the field, above the search. */
    label: string;
    /** Submit the choice under this name. */
    name?: string | undefined;
    /** Identifies the data behind `load`. Another key drops the results of the old source and asks again. */
    sourceKey?: string | undefined;
    /** The ID of the search field, where an error link leads. */
    id?: string | undefined;
    /** Help below the label. */
    description?: ReactNode;
    /** What to correct, below the choices. */
    error?: string | undefined;
    /**
     * Mark the field and let the browser hold back a form without a choice. The choice can then change but not be
     * cleared.
     * @default false
     */
    required?: boolean | undefined;
    /**
     * Disable every control and leave the choice out of a submitted form.
     * @default false
     */
    disabled?: boolean | undefined;
    /** Replace the provider's labels for this field. */
    labels?: ChoiceLabels | undefined;
    /** Supply a display name when the initial selection is outside the available results. */
    getChoiceLabel?: ((value: string) => string | undefined) | undefined;
    /** Find the choices for a query. Pass the signal on to stop a request that is no longer needed. */
    load: (query: string, signal: AbortSignal) => Promise<readonly Choice[]>;
    /**
     * Choices found earlier for the first search term, such as on the server. They are on the page at once and `load`
     * waits for another term. Later changes have no effect.
     */
    defaultChoices?: readonly Choice[] | undefined;
    /**
     * How long typing pauses before `load` runs, in milliseconds. Pass 0 to ask on every change.
     * @default 200
     */
    debounce?: number | undefined;
    /**
     * How many results are on the page at first. Show more adds as many again. Pass `Infinity` to show every result.
     * @default 8
     */
    limit?: number | undefined;
    /** Receives the value of the choice, or null after it was cleared. */
    onChange?: ((choice: string | null) => void) | undefined;
    /** Receives the search term at once, before the pause of `debounce`. */
    onQueryChange?: ((query: string) => void) | undefined;
  } & RootProps<HTMLDivElement>;
/** A name can run in another direction than the words around it. */
function Named({ text, name }: { text: string; name: string }) {
  const start = text.indexOf(name);
  if (start < 0) return text;
  return (
    <>
      {text.slice(0, start)}
      <bdi>{name}</bdi>
      {text.slice(start + name.length)}
    </>
  );
}
export function AsyncChoice({
  label,
  name,
  value,
  defaultValue,
  onChange,
  query,
  defaultQuery,
  onQueryChange,
  load,
  defaultChoices,
  debounce = 200,
  limit = 8,
  sourceKey,
  id: fieldId,
  description,
  error,
  required = false,
  disabled = false,
  labels: own,
  getChoiceLabel,
  ref,
  ...rest
}: AsyncChoiceProps) {
  const [aria, attributes] = splitAria(rest);
  const labels = useFormLabels("asyncChoice", own);
  const [choice, set] = useControllable(value, defaultValue ?? null, onChange);
  const [term, search] = useControllable(query, defaultQuery ?? "", onQueryChange);
  const results = useChoices({ term, load, limit, pause: debounce, source: sourceKey, initial: defaultChoices });
  const { status, choices, visible } = results;
  const { hidden, name: display } = useSelection({
    choice,
    choices,
    visible,
    source: sourceKey,
    getLabel: getChoiceLabel,
  });
  const id = useId();
  const groupId = id + "-group";
  const errorId = error ? groupId + "-error" : undefined;
  const searchId = fieldId || id;
  useEarlyInput(() => editedValue(searchId), search);
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(root, ref);
  const input = useRef<HTMLInputElement>(null);
  // New results can remove the focused choice or button.
  const retained = useRetainedFocus(input);
  // The search field is always there. A list can be empty, late or replaced by a failure.
  useConstraint(input, required && choice === null ? labels.required : "");
  const [initial] = useState({ term: defaultQuery ?? "", choice: defaultValue ?? null });
  useFormReset(root, () => {
    if (value === undefined) set(initial.choice);
    if (query === undefined) search(initial.term);
  });
  const messages = {
    pending: labels.loading,
    failed: labels.failure,
    ready: choices.length ? labels.count(visible.length, choices.length) : labels.noMatches,
  };
  return (
    <Input.Wrapper
      {...rootProps("aq-options", attributes)}
      ref={merged}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Engines place a legend differently in a grid.
      role="group"
      id={groupId}
      labelElement="div"
      label={label}
      required={required}
      description={description}
      error={error}
      {...headedBy(groupId + "-label", aria)}
    >
      <div className="aq-options-body" {...retained}>
        {/* The selected value survives filtering. */}
        {name && choice !== null && hidden && <input type="hidden" name={name} value={choice} disabled={disabled} />}
        <TextInput
          ref={input}
          id={searchId}
          disabled={disabled}
          // Error links lead here, so the message belongs to this field too. The search term itself is never invalid.
          attributes={{ input: { "aria-describedby": errorId, "aria-invalid": false } }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) e.preventDefault();
          }}
          label={labels.search}
          type="search"
          value={term}
          onChange={(e) => search(e.currentTarget.value)}
        />
        <div className="aq-options-status">
          <output data-status={status}>{messages[status]}</output>
          {/* The button keeps its place while nothing is chosen, so the first choice moves nothing under the pointer. */}
          {!required && (
            <Button
              size="compact-sm"
              variant="subtle"
              disabled={disabled}
              data-unused={choice === null || undefined}
              onClick={() => {
                input.current?.focus();
                set(null);
              }}
            >
              {labels.clear}
            </Button>
          )}
        </div>
        {status === "failed" && (
          <Button
            variant="default"
            disabled={disabled}
            onClick={() => {
              input.current?.focus();
              results.retry();
            }}
          >
            {labels.retry}
          </Button>
        )}
        {visible.length > 0 && (
          <ChoiceList
            choices={visible}
            name={name ?? id}
            value={choice}
            onChange={set}
            invalid={!!error}
            disabled={disabled}
            more={labels.more}
            onMore={results.showMore}
            aria-labelledby={groupId + "-label"}
            aria-describedby={idList(errorId, !!description && groupId + "-description")}
            aria-required={required}
            aria-busy={status === "pending"}
          />
        )}
        {hidden && (display || status !== "pending") && (
          <span>{display ? <Named text={labels.selected(display)} name={display} /> : labels.unavailable}</span>
        )}
      </div>
    </Input.Wrapper>
  );
}
