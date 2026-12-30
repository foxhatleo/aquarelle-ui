import { AquarelleProvider, Stack, Switch, Text, type AquarelleProviderProps } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { createContext, use, useMemo, useState } from "react";

import { Reference, Types } from "../catalog/reference";
import { brand, issues, Sharing } from "../examples/brand-theme";
import { Chapter, Source } from "../reference";
import { exampleSource } from "../source";

import "../catalog/guide.css";

const Preview = createContext<{ branded: boolean; show?: (branded: boolean) => void }>({ branded: false });

/** The provider of the Theme page. One provider owns a document, so a preview of a theme changes the whole page. */
export function ThemePreview(props: AquarelleProviderProps) {
  const [branded, show] = useState(false);
  const preview = useMemo(() => ({ branded, show }), [branded]);
  return (
    <Preview value={preview}>
      <AquarelleProvider {...props} {...(branded && brand)} />
    </Preview>
  );
}

export function Theme() {
  const { branded, show } = use(Preview);
  return (
    <Chapter
      section="Foundations"
      title="Theme"
      description="Set the accent, corners, fonts and labels once on the provider. Every component follows."
    >
      <article className="aq-prose">
        <h2>Set defaults</h2>
        <p>
          Start with one of the twelve named accents. Change a single role with <code>colors</code>, in the scheme where
          it needs another value.
        </p>
        <CodeBlock
          language="TSX"
          wrap
          showWrapControl={false}
          source={`<AquarelleProvider
  accent="jade"
  radius="sm"
  fonts={{ sans: '"Atkinson Hyperlegible", system-ui, sans-serif' }}
  colors={{ light: { text: "#201e28" } }}
  locale="fr"
  labels={{ close: "Fermer", dataTable: { next: "Suivant" } }}
>
  {children}
</AquarelleProvider>`}
        />
        <p>Load the font yourself. Keep these objects outside the component that renders the provider.</p>
        <h2>Use your brand color</h2>
        <p>
          Pass ten opaque hex colors from pale to deep as the <code>accent</code>. To change the defaults of a component
          everywhere, pass Mantine theme options as <code>extendTheme</code>. The example does both. Its larger buttons
          come from the theme.
        </p>
      </article>
      <Stack className="plate">
        <Switch
          label="Use the brand theme"
          description="Changes this whole page"
          checked={branded}
          onChange={(event) => show?.(event.currentTarget.checked)}
        />
        <Sharing />
        <Text c="text-muted">{issues.length} pairs below the minimum contrast in light and dark</Text>
      </Stack>
      <Source open code={exampleSource("brand-theme")} />
      <article className="aq-prose">
        <h2>Check the contrast</h2>
        <p>
          <code>contrastIssues</code> compares the pairs that the components use, in one scheme at a time. Each result
          names the two roles, their ratio and the minimum. Run it in a test when you change the ramp or{" "}
          <code>colors</code>. The provider throws an error for a pair that fails. Check your own surfaces, images and
          the fixed colors you set on a component yourself.
        </p>
        <h2>Style plain HTML</h2>
        <p>
          Without React, import <code>@aquarelle-ui/tokens/styles.css</code> and give a region the class. It takes a
          named accent and its own scheme.
        </p>
        <CodeBlock
          language="HTML"
          wrap
          showWrapControl={false}
          source={'<section class="aq-theme" data-accent="rose" data-appearance="dark">…</section>'}
        />
      </article>
      <section className="aq-guide">
        <h2>Provider props</h2>
        <Reference name="AquarelleProvider" demo={{ args: {}, names: [] }} />
        <Types components={["AquarelleProvider"]} />
      </section>
    </Chapter>
  );
}
