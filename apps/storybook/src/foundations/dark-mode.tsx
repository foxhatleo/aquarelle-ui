import { CodeBlock } from "@aquarelle-ui/react/code";

import { AppearanceToggle } from "../examples/appearance-toggle";
import { Chapter, PageLink, Source } from "../reference";
import { exampleSource } from "../source";

export function DarkMode() {
  return (
    <Chapter
      section="Foundations"
      title="Dark mode"
      description={
        <>
          An app follows the system until the reader chooses. Offer the choice with <code>useAquarelle</code>.
        </>
      }
    >
      <div className="plate">
        <AppearanceToggle />
      </div>
      <Source open code={exampleSource("appearance-toggle")} />
      <article className="aq-prose">
        <h2>What the provider does</h2>
        <p>
          <code>setAppearance</code> saves the choice in the browser and applies it in every open tab.{" "}
          <code>resetAppearance</code> forgets it and returns to the <code>defaultAppearance</code> of the provider,
          which is the system setting unless you pass another.
        </p>
        <p>
          The saved choice is known only in the browser. Add the script from{" "}
          <PageLink href="./?path=/story/start-here--integration">Integration</PageLink> to the head of the document, so
          that a dark page does not start with a white flash.
        </p>
        <h2>Keep the choice yourself</h2>
        <p>
          To store it with an account, pass the current value and a handler. The provider then saves nothing, and a
          reset asks your handler for <code>system</code>. This guide works that way, so the switch above also moves the
          setting in the toolbar.
        </p>
        <CodeBlock
          language="TSX"
          wrap
          showWrapControl={false}
          source={`<AquarelleProvider
  appearance={account.appearance}
  onAppearanceChange={saveAppearance}
>
  {children}
</AquarelleProvider>`}
        />
        <h2>Write styles for both schemes</h2>
        <p>
          Color variables such as <code>--aq-surface</code> and <code>--aq-accent</code> have a value for each scheme,
          so most styles need no dark rule. For anything else, use <code>light-dark()</code> or match{" "}
          <code>[data-mantine-color-scheme="dark"]</code> on the <code>html</code> element. Pages always print in light.
        </p>
      </article>
    </Chapter>
  );
}
