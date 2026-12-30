import type { ReactNode } from "react";

import { ToneIcon } from "./tone-icon.js";

/** What went wrong inside a component, announced when it appears. */
export function FailureMessage({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="alert" className={className ? "aq-message " + className : "aq-message"}>
      <ToneIcon tone="danger" />
      <div>{children}</div>
    </div>
  );
}
