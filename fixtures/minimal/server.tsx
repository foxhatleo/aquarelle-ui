import { readFileSync, writeFileSync } from "node:fs";

import { renderToString } from "react-dom/server";

import { App } from "./app";

const file = "dist/index.html";
const html = readFileSync(file, "utf8");
const markup = renderToString(<App nonce={crypto.randomUUID()} />);
writeFileSync(
  file,
  html.replace('<main id="root"></main>', () => '<main id="root">' + markup + "</main>"),
);
