import { addons, types, type StoryEntry } from "storybook/manager-api";

import { theme, systemScheme, resolveScheme } from "../src/catalog/theme";

addons.setConfig({
  theme: theme(undefined, "light"),
  sidebar: { showRoots: true },
  // Guides and workflows have no props to edit.
  layoutCustomisations: { showPanel: (state, shown) => !!state.storyId?.startsWith("components-") && shown },
});
addons.register("aquarelle/appearance", (api) => {
  function refresh() {
    const { accent, appearance } = api.getGlobals();
    api.setOptions({ theme: theme(accent, resolveScheme(appearance)) });
  }
  // Let Storybook commit the user's global selection before reading it back.
  const schedule = () => requestAnimationFrame(refresh);
  api.on("setGlobals", schedule);
  api.on("globalsUpdated", schedule);
  systemScheme().addEventListener("change", refresh);
  schedule();
});

// Named states and parts inherit the parameters of Playground, but not what its snippet shows. Offer no code to copy
// there. The documentation addon registers its panel first.
addons.register("aquarelle/code", (api) => {
  const id = "storybook/docs/panel";
  const panel = addons.getElements(types.PANEL)[id];
  if (!panel) throw Error("Storybook has no Code tab");
  addons.add(id, {
    ...panel,
    disabled: (parameters) => {
      if (typeof panel.disabled === "function" ? panel.disabled(parameters) : panel.disabled) return true;
      return !!parameters?.catalog && api.getCurrentStoryData()?.name !== "Playground";
    },
  });
});

const controls = "aquarelle/controls";
type ArgsChange = { storyId: string; updatedArgs?: Record<string, unknown> };
type Pending = { storyId: string; count: number } | undefined;

addons.register(controls, (api) => {
  // The development channel can omit args when they share the initialArgs
  // object. A prepared story with explicit args (including URL overrides) wins.
  api.on("storyPrepared", ({ id, args, initialArgs }: Pick<StoryEntry, "id" | "args" | "initialArgs">) => {
    const story = api.getCurrentStoryData();
    if (story?.type === "story" && !story.refId && story.id === id && args == null && initialArgs) {
      void api.updateStory(id, { args: initialArgs });
    }
  });

  // Storybook reports args after rendering. When Reset overtakes an edit, both
  // replies can contain the original value. Publish each edit to the manager
  // immediately so Controls sees the transition back to the original value.
  function begin({ storyId, updatedArgs }: ArgsChange) {
    const story = api.getCurrentStoryData();
    if (story?.type !== "story" || story.refId || story.id !== storyId) return;
    if (failed === storyId) recovering = storyId;
    failed = undefined;
    if (updatedArgs) {
      const args = { ...story.args, ...updatedArgs };
      for (const key of Object.keys(updatedArgs)) {
        if (args[key] === undefined) delete args[key];
      }
      void api.updateStory(storyId, { args });
    }
    // updateStory updates an existing index. Track each outstanding request in
    // reactive addon state so overlapping edits are visible independently.
    void api.setAddonState<Pending>(controls, (pending) => ({
      storyId,
      count: pending?.storyId === storyId ? pending.count + 1 : 1,
    }));
  }

  // A story that threw stays on its error page, whatever its new arguments are. Mount it again after the next change.
  let failed: string | undefined;
  let recovering: string | undefined;
  api.on("storyThrewException", () => {
    failed = api.getCurrentStoryData()?.id;
  });
  api.on("updateStoryArgs", begin);
  api.on("resetStoryArgs", begin);
  api.on("storyArgsUpdated", ({ storyId }: ArgsChange) => {
    if (recovering === storyId) api.emit("forceRemount", { storyId });
    recovering = undefined;
    void api.setAddonState<Pending>(controls, (pending) => {
      if (pending?.storyId !== storyId) return pending;
      return pending.count > 1 ? { storyId, count: pending.count - 1 } : undefined;
    });
  });
});
