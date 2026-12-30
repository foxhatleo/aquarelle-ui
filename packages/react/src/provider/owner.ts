import { useMantineColorScheme } from "@mantine/core";
import { useIsomorphicEffect } from "@mantine/hooks";
import { useRef } from "react";

const attribute = "data-mantine-color-scheme";
declare const process: { env: { NODE_ENV?: string } };
/** Writes the scheme of one provider to the document. The last entry is the one whose page is shown. */
const owners = new Set<() => void>();
let warned = false;

/**
 * Print in the light scheme, report a second provider in development, and hand the document back when one of them leaves.
 */
export function DocumentOwner() {
  const { colorScheme } = useMantineColorScheme();
  const latest = useRef(colorScheme);
  useIsomorphicEffect(() => {
    latest.current = colorScheme;
  }, [colorScheme]);
  useIsomorphicEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        latest.current === "auto" ? matchMedia("(prefers-color-scheme: dark)").matches : latest.current === "dark";
      root.setAttribute(attribute, dark ? "dark" : "light");
    };
    // Only the document changes for paper. Its attribute selects the light rules of every component, and the reader's
    // choice stays. Mantine writes it again when the choice or the system scheme changes, even during printing.
    const lighten = () => {
      if (root.getAttribute(attribute) !== "light") root.setAttribute(attribute, "light");
    };
    const writes = new MutationObserver(lighten);
    const start = () => {
      lighten();
      writes.observe(root, { attributeFilter: [attribute] });
    };
    const finish = () => {
      writes.disconnect();
      apply();
    };
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", finish);
    owners.add(apply);
    if (owners.size > 1 && !warned && process.env.NODE_ENV !== "production") {
      warned = true;
      console.error(
        "AquarelleProvider: this page has more than one. They share the root element, so the last one decides the " +
          "colors and scheme of all. Keep one, and use the .aq-theme stylesheet for a region of its own.",
      );
    }
    return () => {
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", finish);
      writes.disconnect();
      owners.delete(apply);
      Array.from(owners).at(-1)?.();
    };
  }, []);
  return null;
}
