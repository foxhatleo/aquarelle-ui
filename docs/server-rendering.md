# Server rendering

For a server-rendered app, set the appearance before the browser paints the page. For a browser-only app,
use the [script in Integration](INTEGRATION.md#avoid-a-light-flash).

## Next.js layout

Pass the same appearance and direction to the document, the script and the provider.

```tsx
import "@aquarelle-ui/react/styles.css";
import { AquarelleProvider } from "@aquarelle-ui/react";
import { AppearanceScript, getDocumentProps } from "@aquarelle-ui/react/ssr";
import type { ReactNode } from "react";

export default function Layout({ children }: { children: ReactNode }) {
  const direction = "ltr";
  const defaultAppearance = "system";
  return (
    <html lang="en" {...getDocumentProps({ defaultAppearance, direction })}>
      <head>
        <AppearanceScript defaultAppearance={defaultAppearance} />
      </head>
      <body>
        <AquarelleProvider defaultAppearance={defaultAppearance} direction={direction}>
          {children}
        </AquarelleProvider>
      </body>
    </html>
  );
}
```

- The layout can stay a server component.
- Callbacks, hooks, theme options with functions and compound parts such as `Menu.Item` need a client component. Flat
  exports such as `MenuItem` work in both.
- **Open dialogs and menus are missing from the server's HTML**, also with `defaultOpened`. Put a sign-in form or a
  consent notice in the page itself.
- Use CSS for differences between light and dark. The server does not know the reader's scheme.

## Content security policy

Pass the nonce of the request to both `AppearanceScript` and `AquarelleProvider`. The [Next.js CSP
guide](https://nextjs.org/docs/app/guides/content-security-policy) explains the policy, and our fixture has a
[proxy](../fixtures/next/proxy.ts) and a [document](../fixtures/next/app/document.tsx) to adapt.

- A new nonce for each document requires dynamic rendering.
- The policy must allow inline style attributes, as `style-src-attr 'unsafe-inline'` does. A stricter one is not
  supported.

## Highlight code on the server

A server or a build can color the code first. The browser then loads no highlighter for it.

```tsx
import { CodeBlock } from "@aquarelle-ui/react/code";
import { highlightCode } from "@aquarelle-ui/react/ssr";

export async function Sample({ source }: { source: string }) {
  return <CodeBlock language="TSX" source={source} tokens={await highlightCode(source, "TSX")} />;
}
```

See [Colors in code](customization.md#colors-in-code) for supported languages and limits.
