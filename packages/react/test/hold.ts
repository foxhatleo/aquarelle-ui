import { vi } from "vitest";

import { grammars, type Language } from "../src/code/languages.js";

/** Hold the grammar of a language back until it is released. Use one that no earlier test of the file has loaded. */
export function hold(language: Language) {
  const original = grammars[language];
  const gate = Promise.withResolvers<void>();
  const loader = vi.spyOn(grammars, language).mockImplementation(async () => {
    await gate.promise;
    return original();
  });
  return { loader, release: gate.resolve };
}
