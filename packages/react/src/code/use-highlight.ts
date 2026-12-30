import { startTransition, useEffect, useMemo, useRef, useState } from "react";

import { createPainter, load, loaded, paintInSteps, step, type Painter } from "./highlight.js";
import type { Language } from "./languages.js";
import type { CodeToken } from "./tokens.js";

const none: readonly (readonly CodeToken[])[] = [];

/**
 * The tokens of the first lines of a source. Lines that have none yet are plain. Without a language nothing is loaded.
 * The first render has no tokens on any side, so it matches the markup of a server.
 */
export function useHighlight(lines: readonly string[], language: Language | undefined) {
  // Each time the painter has read more it comes in a new object.
  const [read, keep] = useState<{ painter: Painter }>();
  // The next words can arrive before the first ones are done. The work so far still counts.
  const begun = useRef<Painter>(undefined);
  // A painter only remembers what it has read, so painting the same lines again gives the same tokens. A reply grows by a
  // few words at a time, and this colors them in the render that shows them. Its last line would flicker otherwise.
  const painted = useMemo(
    () => (read && read.painter.grammar === loaded(language) ? read.painter.paint(lines, step) : undefined),
    [read, language, lines],
  );
  const done = !language || painted?.done;
  useEffect(() => {
    if (done) return;
    let current = true;
    async function finish(name: Language) {
      const grammar = await load(name);
      if (!grammar || !current) return;
      if (begun.current?.grammar !== grammar) begun.current = createPainter(grammar);
      const painter = begun.current;
      // Drawing a long source takes a while too, so let the reader interrupt it.
      if (await paintInSteps(painter, lines, () => !current)) startTransition(() => keep({ painter }));
    }
    void finish(language);
    return () => {
      current = false;
    };
  }, [done, language, lines]);
  return painted?.tokens ?? none;
}
