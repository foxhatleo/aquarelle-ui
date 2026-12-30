const examples = import.meta.glob<string>("./examples/*.{ts,tsx}", { query: "?raw", eager: true, import: "default" });
export function exampleSource(name: string, extension = "tsx") {
  const code = examples["./examples/" + name + "." + extension];
  if (!code) throw new Error("Missing example " + name);
  return code;
}
