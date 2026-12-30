import "@aquarelle-ui/react/styles.css";
import { hydrateRoot } from "react-dom/client";

import { App } from "./app";
const root = document.getElementById("root");
const nonce = document.querySelector<HTMLStyleElement>("style[data-mantine-styles]")?.nonce;
if (!root || !nonce) throw Error("Missing server markup");
hydrateRoot(root, <App nonce={nonce} />, { onRecoverableError: (error) => console.error(error) });
