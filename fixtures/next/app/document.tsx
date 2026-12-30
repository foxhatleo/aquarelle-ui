import { AquarelleProvider, type Appearance } from "@aquarelle-ui/react";
import { AppearanceScript, getDocumentProps } from "@aquarelle-ui/react/ssr";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import "@aquarelle-ui/react/styles.css";
import "@aquarelle-ui/prose/styles.css";
import "@mantine/core/styles/Mark.layer.css";

/** The document of both root layouts. Only one of them owns the appearance. */
export async function Document({ appearance, children }: { appearance?: Appearance; children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const choice = appearance ? { appearance } : {};
  return (
    <html lang="en" {...getDocumentProps(choice)}>
      <head>
        <AppearanceScript nonce={nonce} {...choice} />
      </head>
      <body>
        <AquarelleProvider nonce={nonce} accent="rose" {...choice}>
          {children}
        </AquarelleProvider>
      </body>
    </html>
  );
}
