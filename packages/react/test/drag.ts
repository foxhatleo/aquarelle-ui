import { act } from "react";

/** What the system hands over while people drag files. */
export function carry(...files: File[]) {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  return data;
}
/** One event of a drag. Returns whether the page kept the browser from acting on it, which would open the file. */
export async function drag(name: string, target: Element, data: DataTransfer, relatedTarget: Element | null = null) {
  const environment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  let kept = false;
  environment.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    await act(async () => {
      const options = { bubbles: true, cancelable: true, composed: true, dataTransfer: data, relatedTarget };
      kept = !target.dispatchEvent(new DragEvent(name, options));
    });
  } finally {
    environment.IS_REACT_ACT_ENVIRONMENT = false;
  }
  return kept;
}
/** Bring files to an element and let them go. */
export async function drop(target: Element, ...files: File[]) {
  const data = carry(...files);
  await drag("dragenter", target, data);
  await drag("dragover", target, data);
  return drag("drop", target, data);
}
