import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative asset paths so the build works under the GitHub Pages sub-path (/eyes-test/).
  base: "./",
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    passWithNoTests: true,
  },
});
