import { NativeSelect, Stack } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { useState } from "react";

import { samples } from "./code-block-samples";

export function Example() {
  const [language, choose] = useState("TSX");
  return (
    <Stack>
      <NativeSelect
        label="Language"
        data={Object.keys(samples)}
        value={language}
        onChange={(event) => choose(event.currentTarget.value)}
        w={200}
      />
      <CodeBlock {...samples[language]!} language={language} lineNumbers />
    </Stack>
  );
}
