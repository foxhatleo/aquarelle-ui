import type { StorybookConfig } from "@storybook/react-vite";

import inventory from "../src/catalog/inventory.json" with { type: "json" };

const settings: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: [
    "../src/guides.stories.tsx",
    "../src/foundations.stories.tsx",
    "../src/components/*.stories.tsx",
    "../src/patterns.stories.tsx",
    "../src/workflows.stories.tsx",
    "../src/*.stories.tsx",
  ],
  // The groups follow the inventory, their components the alphabet and the stories their file.
  storySorts: [
    {
      method: "alphabetical",
      order: ["Start here", "Foundations", "Patterns", "Components", Object.keys(inventory.groups), "Workflows"],
    },
  ],
  staticDirs: [
    "../public",
    { from: "../.cache/notices", to: "/notices" },
    { from: "../../../packages/fonts/dist", to: "/type" },
  ],
  features: {
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
    // The catalog reads the declarations itself. Storybook would put the props of every part in the story file first.
    docgenServer: false,
  },
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  typescript: { reactDocgen: false },
  viteFinal(config) {
    // Storybook builds a browser-only preview. Preserve client directives in the library build.
    config.build ??= {};
    config.build.rolldownOptions ??= {};
    config.build.rolldownOptions.onLog = (level, log, forward) => {
      if (log.code === "MODULE_LEVEL_DIRECTIVE" && log.message.includes("use client")) return;
      forward(level, log);
    };
    return config;
  },
  core: { disableTelemetry: true },
};
export default settings;
