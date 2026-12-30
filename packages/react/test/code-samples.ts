/** One sample of each language. Every fragment has the tone that a reader expects there. */
interface Sample {
  source: string;
  tones: Readonly<Record<string, string>>;
}
export const samples: Readonly<Record<string, Sample>> = {
  HTML: {
    source: `<!-- Card -->
<style>
  .card > a { color: #0a7f5b; }
</style>
<a href="/tide?a=1&amp;b=2" hidden>Tide</a>
<script>const depth = \`\${16} m\`; // metres</script>`,
    tones: { "<!-- Card -->": "comment", ".card": "tag", color: "property", href: "property", const: "keyword" },
  },
  XML: {
    source: '<svg viewBox="0 0 24 24">\n  <path d="M4 12l5 5"/>\n</svg>',
    tones: { svg: "tag", viewBox: "property", '"0 0 24 24"': "string" },
  },
  Java: {
    source: 'public final class Tide extends Row {\n  int depth() { return Math.max(16, read("a")); }\n}',
    tones: { public: "keyword", Tide: "type", int: "type", max: "function", "16": "number", '"a"': "string" },
  },
  JavaScript: {
    source: "import tide from './tide.js';\n/* Metres */\nexport const read = async () => tide.depth(16) ?? null;",
    tones: { import: "keyword", "'./tide.js'": "string", "/* Metres */": "comment", depth: "function", null: "number" },
  },
  JSX: {
    source: "const row = <li key={id} onClick={() => open(id)}>Don't {name}</li>;",
    tones: { const: "keyword", li: "tag", key: "property", onClick: "property", open: "function" },
  },
  TypeScript: {
    source: "type Row<T> = T extends object ? { [K in keyof T]?: Row<T[K]> } : T;\nconst a = b as Row<string>;",
    tones: { type: "keyword", Row: "type", extends: "keyword", keyof: "keyword", as: "keyword", string: "type" },
  },
  TSX: {
    source: `export function List<T extends { id: string }>({ rows }: Props<T>) {
  if (rows.length > 3) return null;
  return (
    <ul className="list" onClick={() => setOpen(true)}>
      {rows.map((row) => (
        <Item key={row.id} tone="info" />
      ))}
    </ul>
  );
}`,
    tones: {
      List: "function",
      Props: "type",
      ul: "tag",
      onClick: "property",
      setOpen: "function",
      true: "number",
      map: "function",
      Item: "type",
      '"info"': "string",
    },
  },
  Python: {
    source: 'async def label(self, unit: str = "m") -> str:\n    return f"{self.name}: {depth:>8.2f}" # done',
    tones: { async: "keyword", label: "function", str: "type", '"m"': "string", "# done": "comment" },
  },
  Ruby: {
    source: 'class Survey < Struct\n  def read(path) = raise "Bad #{path}" unless nil\nend',
    tones: { class: "keyword", Survey: "type", read: "function", nil: "number", end: "keyword" },
  },
  Go: {
    source: 'func (r *Reading) Label(unit string) error {\n\treturn fmt.Errorf("no %v", nil) // none\n}',
    tones: { func: "keyword", Reading: "type", Label: "function", string: "type", nil: "number", "// none": "comment" },
  },
  Rust: {
    source: "impl<'a, T> Parser<'a, T> {\n    pub fn next(&mut self) -> Option<&'a str> { let c = 'x'; None }\n}",
    tones: { impl: "keyword", "'a": "type", Parser: "type", next: "function", "'x'": "string" },
  },
  CSS: {
    source: ".card:hover { --gap: 1.5rem; padding: calc(var(--gap) * 2) !important; }",
    tones: { ".card:hover": "tag", "--gap": "property", "1.5rem": "number", calc: "function" },
  },
  JSON: {
    source: '{\n  "depth": 16.5,\n  "open": true,\n  "name": "Jetty"\n}',
    tones: { '"depth"': "property", "16.5": "number", true: "number", '"Jetty"': "string" },
  },
  YAML: {
    source: "# Tides\nstations:\n  - name: Jetty\n    depth: 16",
    tones: { "# Tides": "comment", stations: "property", Jetty: "string", "16": "number" },
  },
  Bash: {
    source: 'for file in *.csv; do\n  echo "Rows: $file" # name\ndone',
    tones: { for: "keyword", echo: "function", '"Rows: $file"': "string", "# name": "comment", done: "keyword" },
  },
  SQL: {
    source: "SELECT COUNT(*) FROM tide WHERE name LIKE 'North%' LIMIT 10; -- all",
    tones: { SELECT: "keyword", COUNT: "function", "'North%'": "string", "10": "number", "-- all": "comment" },
  },
  C: {
    source: '#include <stdio.h>\nstatic int read(const char *a) { return printf("%s", a); }',
    tones: { "#include": "keyword", int: "type", read: "function", '"%s"': "string", return: "keyword" },
  },
  "C++": {
    source: "template <typename T>\nclass Survey : public Base<T> { std::vector<T> rows; };",
    tones: { template: "keyword", Survey: "type", Base: "type" },
  },
  "C#": {
    source: 'public async Task<string> LabelAsync(int id) { return $"No {id}"; }',
    tones: { async: "keyword", Task: "type", LabelAsync: "function", int: "type" },
  },
  PHP: {
    source: "<?php\nfinal class Row { public function label(?int $digits = null): string { return round($digits); } }",
    tones: { final: "keyword", Row: "type", label: "function", int: "type", null: "number", round: "function" },
  },
  Swift: {
    source: 'struct Row: Codable {\n  var depth: Double? = 16.5\n  func label() -> String { "\\(depth) m" }\n}',
    tones: { struct: "keyword", Row: "type", var: "keyword", "16.5": "number", label: "function" },
  },
  Kotlin: {
    source: 'data class Row(val name: String)\nfun main() = listOf(1).map { "$it m" } // one',
    tones: { data: "keyword", Row: "type", val: "keyword", listOf: "function", "// one": "comment" },
  },
  Markdown: {
    source: "# Tides\n\nSome `code` and a [link](https://example.com).",
    tones: { "# Tides": "keyword", "`code`": "string", "https://example.com": "function" },
  },
};
