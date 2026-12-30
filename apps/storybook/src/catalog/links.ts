import inventory from "./inventory.json";
export function pathFor(name: string) {
  return (
    "@aquarelle-ui/react" + (Object.entries(inventory.entries).find(([, names]) => names.includes(name))?.[0] ?? "")
  );
}
export function groupFor(name: string) {
  return Object.entries(inventory.groups).find(([, names]) => names.includes(name))?.[0];
}
// These pages moved to another group and set the ID they had, so that saved links still work.
const moved: Record<string, string> = { ConfirmDialog: "Feedback", Disclosure: "Motion" };
export function pageUrl(name: string) {
  const group = moved[name] ?? groupFor(name);
  if (!group) throw Error("Unlisted component " + name);
  return "./?path=/docs/components-" + group.toLowerCase().replaceAll(" ", "-") + "-" + name.toLowerCase() + "--docs";
}

export function withGlobals(url: string, globals: Record<string, unknown>) {
  const settings = ["appearance", "accent", "direction"].flatMap((key) =>
    typeof globals[key] === "string" ? [key + ":" + encodeURIComponent(globals[key])] : [],
  );
  return settings.length ? url + "&globals=" + settings.join(";") : url;
}
export function sourceComponents(code: string) {
  const names = new Set<string>();
  for (const match of code.matchAll(/import\s*\{([^}]+)\}\s*from "@aquarelle-ui\/react[^"]*"/g)) {
    for (const name of match[1]!.split(",").map((s) => s.trim().split(" ")[0]!)) {
      if (groupFor(name)) names.add(name);
    }
  }
  // Keep the workflow components ahead of supporting layout and type.
  const priority = (name: string) => {
    if (pathFor(name) !== "@aquarelle-ui/react") return 0;
    return ["Layout", "Typography and reading"].includes(groupFor(name) ?? "") ? 2 : 1;
  };
  return [...names].toSorted((a, b) => priority(a) - priority(b));
}
