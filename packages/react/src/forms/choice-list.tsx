"use client";
import { useEffect, useRef, type AriaAttributes } from "react";

import { Button } from "../state/actions.js";
import { Radio } from "../state/inputs.js";
import type { Choice } from "./async-choice.js";

interface ChoiceListProps extends AriaAttributes {
  choices: readonly Choice[];
  name: string;
  value: string | null;
  onChange: (value: string) => void;
  invalid: boolean;
  disabled: boolean;
  /** Reveal more choices. Undefined once all are there. */
  onMore: (() => void) | undefined;
  more: string;
}
export function ChoiceList(props: ChoiceListProps) {
  const { choices, name, value, onChange, invalid, disabled, onMore, more, ...aria } = props;
  const list = useRef<HTMLDivElement>(null);
  const next = useRef<number>(undefined);
  // Continue at the first new choice, because the button goes away with the last ones.
  useEffect(() => {
    if (next.current === undefined) return;
    list.current?.querySelectorAll("input")[next.current]?.focus();
    next.current = undefined;
  });
  return (
    <>
      <div ref={list} className="aq-options-list" role="radiogroup" aria-invalid={invalid} {...aria}>
        {choices.map((item) => (
          <Radio
            key={item.value}
            name={name}
            label={item.label}
            value={item.value}
            checked={item.value === value}
            error={invalid}
            disabled={disabled}
            onChange={() => onChange(item.value)}
          />
        ))}
      </div>
      {onMore && (
        <Button
          size="xs"
          variant="default"
          disabled={disabled}
          onClick={() => {
            next.current = choices.length;
            onMore();
          }}
        >
          {more}
        </Button>
      )}
    </>
  );
}
