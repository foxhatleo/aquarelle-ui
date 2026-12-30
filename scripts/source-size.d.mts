export type Exceptions = Record<string, { limit: number; reason: string }>;
export function oversized(sources: Record<string, string>, exceptions?: Exceptions): string[];
