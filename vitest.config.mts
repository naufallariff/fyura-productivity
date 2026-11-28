import path from "node:path";
import { defineConfig, configDefaults } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "server-only": path.resolve(import.meta.dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx", "src/**/*.test.ts"],
    exclude: [
      ...configDefaults.exclude,
      ...(process.env.RUN_DB_TESTS === "1" ? [] : ["tests/backend/database.test.ts"]),
    ],
    coverage: { provider: "v8", reporter: ["text", "html"] },
  },
});
