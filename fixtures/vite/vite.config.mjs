import { defineConfig } from "vite";

// This fixture is client-only. Next separately exercises the preserved client boundaries.
export default defineConfig({
  build: {
    // The size check reads which files load on demand.
    manifest: true,
    rolldownOptions: {
      onwarn(warning, forward) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && warning.message.includes("use client")) return;
        forward(warning);
      },
    },
  },
});
