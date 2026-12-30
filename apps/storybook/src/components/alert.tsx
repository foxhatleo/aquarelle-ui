import { Alert, Button, useControllable } from "@aquarelle-ui/react";
import { useRef, useEffect } from "react";

export const defaults = {
  color: "warning",
  title: "Check the station code",
  children: "Enter a reference beginning with NW.",
  withCloseButton: true,
  defaultVisible: true,
  closeButtonLabel: "Dismiss warning",
} as const;
export function Example(props: Parameters<typeof Alert>[0] = defaults) {
  const { visible, defaultVisible, onVisibleChange, ...rest } = props;
  const [shown, show] = useControllable(visible, defaultVisible ?? true, onVisibleChange);
  const host = useRef<HTMLDivElement>(null);
  const previous = useRef(shown);
  useEffect(() => {
    if (previous.current !== shown) host.current?.querySelector("button")?.focus();
    previous.current = shown;
  }, [shown]);
  return (
    <div ref={host}>
      <Alert {...rest} visible={shown} onVisibleChange={show}>
        <bdi>{props.children ?? defaults.children}</bdi>
      </Alert>
      {!shown && (
        <Button variant="default" onClick={() => show(true)}>
          Show warning
        </Button>
      )}
    </div>
  );
}
