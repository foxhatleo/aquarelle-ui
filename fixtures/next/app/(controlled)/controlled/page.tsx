import { CodeBlock } from "@aquarelle-ui/react/code";
import { highlightCode } from "@aquarelle-ui/react/ssr";

import { Originals } from "../../../originals";
import { Hydrated } from "../../hydrated";

const source = "export const depth: number = 16;\n";

export default async function Page() {
  return (
    <main>
      <Originals />
      <CodeBlock data-testid="colored" language="ts" source={source} tokens={await highlightCode(source, "ts")} />
      <CodeBlock data-testid="plain" language="ts" source={source} />
      <Hydrated />
    </main>
  );
}
