import type { AquarelleProviderProps } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { LocalizedProvider, Records } from "./examples/localized";
import { copy, type Language } from "./examples/localized-copy";
import { Source } from "./reference";
import { exampleSource } from "./source";

export default { title: "Workflows/Localized records" } satisfies Meta;

/** The same screen with its own language, direction and labels. The toolbar's direction does not apply. */
const inLanguage = (language: Language): StoryObj => ({
  parameters: {
    fullPage: true,
    lang: copy[language].locale,
    provider: (props: AquarelleProviderProps) => <LocalizedProvider language={language} {...props} />,
  },
  render: () => (
    <>
      <Records language={language} />
      <div className="sample-plate" lang="en" dir="ltr">
        <Source links code={exampleSource("localized")} />
        <Source label="View translations" code={exampleSource("localized-copy", "ts")} />
      </div>
    </>
  ),
});
export const German = inLanguage("german");
export const Arabic = inLanguage("arabic");
export const Japanese = inLanguage("japanese");
