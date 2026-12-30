import type { SpawnOptions } from "node:child_process";

export function serve<T>(
  command: string,
  args: readonly string[],
  options: SpawnOptions,
  check: (url: string) => Promise<T>,
): Promise<T>;
