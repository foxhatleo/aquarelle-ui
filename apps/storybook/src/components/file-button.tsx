import { Button, FileButton, Group, type FileButtonProps } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = { accept: ".csv,.txt", multiple: false, disabled: false };

export function Example({ onPick, renderTrigger, ...props }: Partial<FileButtonProps<boolean>> = {}) {
  const [names, setNames] = useState("");
  return (
    <Group gap="sm">
      <FileButton<boolean>
        {...defaults}
        {...props}
        renderTrigger={renderTrigger ?? ((trigger) => <Button {...trigger}>Import notes</Button>)}
        onPick={(files) => {
          setNames(Array.isArray(files) ? files.map((file) => file.name).join(", ") : files.name);
          onPick?.(files);
        }}
      />
      <output>{names}</output>
    </Group>
  );
}
