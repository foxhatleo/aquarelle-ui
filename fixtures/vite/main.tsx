import { AquarelleProvider } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { accents } from "@aquarelle-ui/tokens";
import { createRoot } from "react-dom/client";

import { Article } from "./article";
import { Screen } from "./screen";

import "@aquarelle-ui/fonts/styles.css";
import "@aquarelle-ui/prose/styles.css";
import "@aquarelle-ui/react/styles.css";

const root = document.getElementById("root");
if (!root) throw Error("Missing application root");
const query = new URLSearchParams(location.search);
const accent = accents.find((name) => name === query.get("accent")) ?? "aqua";
// The page has no code until its address names a language.
const language = query.get("code");
createRoot(root).render(
  <AquarelleProvider accent={accent}>
    <main>
      <Article />
      <Screen />
      {language !== null && <CodeBlock language={language} source="const depth: number = 16;" />}
    </main>
  </AquarelleProvider>,
);
