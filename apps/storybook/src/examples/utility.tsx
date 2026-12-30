import {
  Button,
  Group,
  Stack,
  Text,
  TextInput,
  VisuallyHidden,
  useClipboard,
  useDebouncedValue,
  useDisclosure,
  useElementSize,
  useHotkeys,
  useMediaQuery,
  useReducedMotion,
} from "@aquarelle-ui/react";
import { useRef, useState } from "react";

export function SearchTools() {
  const input = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const [query] = useDebouncedValue(term, 250);
  const [open, { toggle }] = useDisclosure();
  const clipboard = useClipboard();
  const wide = useMediaQuery("(min-width:48em)");
  const reduced = useReducedMotion();
  const { ref, width } = useElementSize();
  useHotkeys([["mod+k", () => input.current?.focus()]]);
  return (
    <Stack ref={ref}>
      <TextInput
        ref={input}
        label="Search station notes"
        value={term}
        onChange={(e) => setTerm(e.currentTarget.value)}
        description="Press Control or Command and K to focus."
      />
      <output>{query ? "Looking for “" + query + "”" : "Enter a title"}</output>
      <Group>
        <Button variant="default" aria-expanded={open} onClick={toggle}>
          Show layout details
        </Button>
        <Button disabled={!term} onClick={() => clipboard.copy(term)}>
          Copy search
        </Button>
      </Group>
      <VisuallyHidden aria-live="polite">{clipboard.copied ? "Search copied" : ""}</VisuallyHidden>
      {open && (
        <Text>
          {wide ? "Wide" : "Narrow"} layout ({Math.round(width)} px) with {reduced ? "reduced" : "standard"} motion
        </Text>
      )}
    </Stack>
  );
}
