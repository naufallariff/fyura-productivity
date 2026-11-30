import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Imported agent guides and archived design examples are not application code.
    ".agents/**",
    "archieve/**",
    "dashborad-ideas/**",
    "test-results/**",
    ".playwright-mcp/**",
  ]),
]);

export default eslintConfig;
