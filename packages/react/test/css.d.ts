declare module "*.css";
interface ImportMeta {
  /** Vite loads the matching modules on demand. */
  glob<T>(patterns: string[]): Record<string, () => Promise<T>>;
}
