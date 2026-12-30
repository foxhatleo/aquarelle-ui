/** The other names of each language, as people write them in labels, fences and file extensions. */
const names = {
  bash: "sh shell zsh shellscript",
  c: "h",
  cpp: "c++ cc cxx hpp",
  csharp: "c# cs",
  css: "",
  go: "golang",
  html: "htm",
  java: "",
  // One grammar reads JavaScript with and without JSX. TypeScript needs two, because `<T>` can begin a type or a tag.
  javascript: "js jsx mjs cjs",
  json: "jsonc",
  kotlin: "kt kts",
  markdown: "md",
  php: "",
  python: "py python3",
  ruby: "rb",
  rust: "rs",
  sql: "",
  swift: "",
  tsx: "",
  typescript: "ts mts cts",
  xml: "svg xsl xsd",
  yaml: "yml",
};
export type Language = keyof typeof names;
const languages = new Map(
  Object.entries(names).flatMap(([id, others]) =>
    `${id} ${others}`
      .trim()
      .split(" ")
      .map((name) => [name, id as Language]),
  ),
);

/** The language that a label names. A label can be any text, and one in a reply from a server can even be no text. */
export const languageOf = (label: unknown) =>
  typeof label === "string" ? languages.get(label.trim().toLowerCase()) : undefined;

/** Bundlers put each of these in a file of its own, which a page loads when it first shows that language. */
export const grammars: Record<Language, () => Promise<{ default: readonly object[] }>> = {
  bash: () => import("@shikijs/langs/shellscript"),
  c: () => import("@shikijs/langs/c"),
  cpp: () => import("@shikijs/langs/cpp"),
  csharp: () => import("@shikijs/langs/csharp"),
  css: () => import("@shikijs/langs/css"),
  go: () => import("@shikijs/langs/go"),
  html: () => import("@shikijs/langs/html"),
  java: () => import("@shikijs/langs/java"),
  javascript: () => import("@shikijs/langs/javascript"),
  json: () => import("@shikijs/langs/json"),
  kotlin: () => import("@shikijs/langs/kotlin"),
  markdown: () => import("@shikijs/langs/markdown"),
  php: () => import("@shikijs/langs/php"),
  python: () => import("@shikijs/langs/python"),
  ruby: () => import("@shikijs/langs/ruby"),
  rust: () => import("@shikijs/langs/rust"),
  sql: () => import("@shikijs/langs/sql"),
  swift: () => import("@shikijs/langs/swift"),
  tsx: () => import("@shikijs/langs/tsx"),
  typescript: () => import("@shikijs/langs/typescript"),
  xml: () => import("@shikijs/langs/xml"),
  yaml: () => import("@shikijs/langs/yaml"),
};
