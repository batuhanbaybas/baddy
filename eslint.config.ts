import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import pluginQuery from "@tanstack/eslint-plugin-query";
import pluginRouter from "@tanstack/eslint-plugin-router";
import globals from "globals";
import tseslint from "typescript-eslint";
import { readdirSync } from "node:fs";

const featureDirectories = readdirSync("src/features", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

function featureImportRules(feature: string) {
  return {
    files: [`src/features/${feature}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*/*", `!@/features/${feature}/**`],
              message: "Access another feature only through @/features/<x> (index.ts).",
            },
            { group: ["@/app/*"], message: "The features/ layer cannot import from app/." },
            {
              group: ["@/shared/ui/*", "@/shared/ui/*/*"],
              message: "Access shared UI through its barrel: @/shared/ui.",
            },
            {
              group: ["react-aria-components", "react-aria", "react-stately"],
              message: "Headless UI is only used inside src/shared/ui; import the wrapped component from @/shared/ui.",
            },
            { group: ["../../*"], message: "Use the @/ alias instead of deep relative imports." },
          ],
        },
      ],
    },
  };
}

export default defineConfig([
  globalIgnores(["dist", "src-tauri", "node_modules", "src/app/routeTree.gen.ts"]),
  ...pluginRouter.configs["flat/recommended"],
  ...pluginQuery.configs["flat/recommended"],
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite(),
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // `any` is strictly forbidden (see .claude/rules/react-frontend.md)
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-function-type": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-expect-error": "allow-with-description" },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
      // Tauri errors are thrown as typed AppError objects, and route loaders throw TanStack Router's `redirect(...)`
      "@typescript-eslint/only-throw-error": [
        "error",
        {
          allow: [
            { from: "file", name: "AppError", path: "src/shared/types/error.ts" },
            { from: "package", name: "Redirect", package: "@tanstack/router-core" },
          ],
        },
      ],
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],

      // Architecture: use the @/ alias instead of deep relative imports
      "no-restricted-imports": [
        "error",
        {
          patterns: [{ group: ["../../*"], message: "Use the @/ alias instead of deep relative imports." }],
        },
      ],
    },
  },
  {
    // The shared/ layer cannot import features or app
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*", "@/app/*"], message: "The shared/ layer cannot import from features/ or app/." },
            { group: ["../../*"], message: "Use the @/ alias instead of deep relative imports." },
          ],
        },
      ],
    },
  },
  // Features access each other only through their public API (index.ts), never internal files.
  // One block per feature folder, so a feature can still reach its OWN internals via @/features/<self>/...
  ...featureDirectories.map((feature) => featureImportRules(feature)),
  {
    // The app shell uses shared UI only through its barrel, never the headless library directly
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/shared/ui/*", "@/shared/ui/*/*"],
              message: "Access shared UI through its barrel: @/shared/ui.",
            },
            {
              group: ["react-aria-components", "react-aria", "react-stately"],
              message: "Headless UI is only used inside src/shared/ui; import the wrapped component from @/shared/ui.",
            },
            { group: ["../../*"], message: "Use the @/ alias instead of deep relative imports." },
          ],
        },
      ],
    },
  },
  {
    // TanStack Router file routes: the router plugin (autoCodeSplitting) handles their HMR,
    // so React Refresh's export rule does not apply to them
    files: ["src/app/routes/**/*.tsx"],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
  {
    // shadcn-generated primitives export cva variant helpers next to components
    files: ["src/shared/ui/primitives/**/*.tsx"],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
  {
    files: ["*.config.ts"],
    languageOptions: { globals: globals.node },
  },
]);
