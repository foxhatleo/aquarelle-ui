import { StatusIndicator } from "@aquarelle-ui/react";

import { pageUrl, withGlobals } from "./links";
import { inlineCode } from "./reference";

/** What helps people decide on a component and use it well. */
export interface AdviceInfo {
  /** Components that fit better in some cases. Each condition completes "Use something else when". */
  alternatives?: Record<string, string>;
  /** Names, keys and focus that the application is responsible for, or that people can rely on. */
  accessibility?: string;
  /** What to do with the example on the page. Leave anything about the component itself to `guidance`. */
  tryIt?: string;
  /** Two ways to handle the same thing. Start `do` with a verb such as "Say", and `avoid` with its -ing form. */
  pair?: { do: string; avoid: string };
}

export function Advice({
  info: { pair, alternatives },
  globals,
}: {
  info: AdviceInfo;
  globals: Record<string, unknown>;
}) {
  return (
    <>
      {pair && (
        <div className="guide-pair">
          <div>
            <StatusIndicator tone="success">Do</StatusIndicator>
            <p>{inlineCode(pair.do)}</p>
          </div>
          <div>
            <StatusIndicator tone="danger">Avoid</StatusIndicator>
            <p>{inlineCode(pair.avoid)}</p>
          </div>
        </div>
      )}
      {alternatives && (
        <>
          <h3 id="guide-alternatives">Use something else when</h3>
          <ul className="guide-alternatives" aria-labelledby="guide-alternatives">
            {Object.entries(alternatives).map(([other, condition]) => (
              <li key={other}>
                {inlineCode(condition)}:{" "}
                <a target="_top" href={withGlobals(pageUrl(other), globals)}>
                  {other}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
