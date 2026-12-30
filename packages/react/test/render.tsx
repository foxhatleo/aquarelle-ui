import "../src/styles/styles.css";
import { act, StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { onTestFinished, vi } from "vitest";

import { AquarelleProvider, type AquarelleProviderProps } from "../src/provider/provider.js";

const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
async function flush(work: () => void) {
  // Real pointer and keyboard events run outside act, so enable the check only around our own updates.
  environment.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    await act(async () => work());
  } finally {
    environment.IS_REACT_ACT_ENVIRONMENT = false;
  }
}

// Distribute, because a plain Omit would merge the controlled and uncontrolled props.
type Without<P, K extends PropertyKey> = P extends unknown ? Omit<P, K> : never;
type Options = Without<AquarelleProviderProps, "children">;
const wrap = (children: ReactNode, options: Options) => (
  <StrictMode>
    <AquarelleProvider {...options}>{children}</AquarelleProvider>
  </StrictMode>
);

/**
 * Open or move at once. Applications cannot pass these, because the time of a movement belongs to the design. A spread
 * can still hand them to Mantine.
 */
export const instant = { transitionProps: { duration: 0 } };
export const still = { transitionDuration: 0 };

/** Mount in StrictMode with the provider. The page is cleaned up after each test. */
export async function render(children: ReactNode, options: Options = {}) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const show = (next: ReactNode, props = options) => flush(() => root.render(wrap(next, props)));
  let mounted = true;
  const unmount = async () => {
    if (!mounted) return;
    mounted = false;
    await flush(() => root.unmount());
    container.remove();
  };
  onTestFinished(unmount);
  await show(children);
  // A dialog that starts open takes focus from a timer. Wait for it, or a busy machine takes focus from the test later.
  if (!vi.isFakeTimers()) await new Promise((done) => setTimeout(done));
  return { container, rerender: show, unmount };
}

/**
 * Put real server markup on the page. The reader can use it until `hydrate` takes over in StrictMode. That returns a
 * reader for the errors React has logged or recovered from since, such as a mismatch.
 */
export async function serve(children: ReactNode, options: Options = {}) {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(wrap(children, options));
  let root: Root | undefined;
  onTestFinished(async () => {
    await flush(() => root?.unmount());
    container.remove();
  });
  const hydrate = async () => {
    const problems: unknown[] = [];
    const log = vi.spyOn(console, "error").mockImplementation((...parts) => problems.push(parts));
    onTestFinished(() => log.mockRestore());
    await flush(() => {
      root = hydrateRoot(container, wrap(children, options), {
        onRecoverableError: (error) => problems.push(error),
      });
    });
    return () => problems;
  };
  const rerender = (next: ReactNode) => flush(() => root?.render(wrap(next, options)));
  return { container, hydrate, rerender };
}
