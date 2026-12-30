"use client";
import { useId, type ReactNode, type MouseEvent } from "react";

import { StatusIndicator, type StatusIndicatorProps } from "../patterns/status-indicator.js";
import { ToneIcon } from "../patterns/tone-icon.js";
import { Button } from "../state/actions.js";
import { headedBy, rootProps, splitAria, splitNames, type RootProps } from "../state/root.js";
import { idList } from "./constraint.js";
import { focusField } from "./focus.js";
import { useFormLabels, type SaveLabels } from "./labels.js";

export interface FormSectionProps extends RootProps<HTMLFieldSetElement> {
  /** The legend of the group. */
  title: ReactNode;
  /**
   * The heading level that fits the surrounding page. Screen readers can then move between sections by heading. The
   * look does not change. Without it the title is no heading.
   * @default undefined
   */
  order?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Help for the whole group, below the title. */
  description?: ReactNode;
  /** The fields. */
  children: ReactNode;
}
export function FormSection({ title, order, description, children, ...rest }: FormSectionProps) {
  const id = useId();
  const Heading = order && (`h${order}` as const);
  return (
    <fieldset
      {...rootProps("aq-fields", rest)}
      aria-describedby={idList(rest["aria-describedby"], !!description && id)}
    >
      {/* The same type as the title of a dialog. */}
      <legend className="aq-dialog-title aq-hyphenate">
        {Heading ? <Heading className="aq-fields-title">{title}</Heading> : title}
      </legend>
      {/* Engines disagree on whether a legend joins a grid on its fieldset, so lay out an inner element. */}
      <div className="aq-fields-body">
        {description && (
          <div id={id} className="aq-fields-description">
            {description}
          </div>
        )}
        {children}
      </div>
    </fieldset>
  );
}
export interface FieldError {
  /** The ID of the field to correct. */
  id: string;
  /** What to correct, as the text of the link. */
  message: string;
}
export interface ErrorSummaryProps extends RootProps {
  /** The fields to correct, in the order of the page. Nothing is on the page while the list is empty. */
  errors: readonly FieldError[];
  /**
   * The heading of the list. The provider translates the default through `labels.errorSummary.title`.
   * @default "Check the following fields"
   */
  title?: ReactNode;
}
export function ErrorSummary({ errors, title, ...rest }: ErrorSummaryProps) {
  const id = useId();
  const labels = useFormLabels("errorSummary");
  const [aria, root] = splitAria(rest);
  if (!errors.length) return null;
  return (
    <section {...rootProps("aq-errors", root)} {...headedBy(id, aria)} tabIndex={-1}>
      <ToneIcon tone="danger" size="1.25rem" />
      <div>
        <strong id={id}>{title ?? labels.title}</strong>
        <ul>
          {errors.map((error, i) => (
            <li key={error.id + i}>
              <a
                className="aq-anchor"
                href={"#" + error.id}
                onClick={(e) => {
                  const target = document.getElementById(error.id);
                  // Otherwise the browser follows the link and scrolls to the field.
                  if (target && focusField(target)) e.preventDefault();
                }}
              >
                {error.message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
export interface SaveBarProps extends RootProps<HTMLDivElement> {
  /**
   * A save is running. Save shows a loader. Both actions keep their focus and do nothing until it ends.
   * @default false
   */
  pending?: boolean | undefined;
  /**
   * Disable both actions without announcing a pending save.
   * @default false
   */
  disabled?: boolean | undefined;
  /** What happened last, such as "Unsaved changes". Screen readers announce every change. */
  status?: ReactNode;
  /**
   * Show the status with the mark and color of this tone. Without it the status is plain text.
   * @default undefined
   */
  statusTone?: StatusIndicatorProps["tone"] | undefined;
  /** Replace the provider's labels for this bar. */
  labels?: SaveLabels | undefined;
}
// Retain the focused action as a form becomes clean. Suppress native submission and reset.
const inactive = {
  "data-disabled": true,
  "aria-disabled": true,
  onClick: (e: MouseEvent<HTMLButtonElement>) => e.preventDefault(),
};
export function SaveBar(props: SaveBarProps) {
  const { pending = false, disabled = false, status, statusTone, labels: own, ...rest } = props;
  const labels = useFormLabels("saveBar", own);
  const [names, root] = splitNames(rest);
  return (
    // The actions come first in the markup, so that a status without room beside them wraps below and never moves them.
    <div {...rootProps("aq-save", root)} {...(Object.keys(names).length > 0 && { role: "group", ...names })}>
      <div className="aq-save-actions">
        <Button type="reset" variant="default" {...((disabled || pending) && inactive)}>
          {labels.reset}
        </Button>
        <Button type="submit" {...(pending ? { loading: true } : disabled && inactive)}>
          {labels.save}
        </Button>
      </div>
      <output>{status && statusTone ? <StatusIndicator tone={statusTone}>{status}</StatusIndicator> : status}</output>
    </div>
  );
}
