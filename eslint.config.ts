import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "src-tauri", "node_modules"]),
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
      // any kesinlikle yasak (bkz. .claude/rules/react-frontend.md)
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
      // Tauri hataları Error değil, tipli AppError nesnesi olarak fırlatılır
      "@typescript-eslint/only-throw-error": [
        "error",
        { allow: [{ from: "file", name: "AppError", path: "src/shared/types/error.ts" }] },
      ],
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],

      // Mimari: derin relatif import yerine @/ alias
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["../../*"], message: "Derin relatif import yerine @/ alias'ını kullan." },
          ],
        },
      ],
    },
  },
  {
    // shared/ katmanı feature veya app import edemez
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*", "@/app/*"], message: "shared/ katmanı features/ veya app/ import edemez." },
            { group: ["../../*"], message: "Derin relatif import yerine @/ alias'ını kullan." },
          ],
        },
      ],
    },
  },
  {
    // feature'lar birbirinin iç dosyalarına değil, sadece public API'sine (index.ts) erişir
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*/*"], message: "Başka bir feature'a sadece @/features/<x> (index.ts) üzerinden eriş." },
            { group: ["@/app/*"], message: "features/ katmanı app/ import edemez." },
            { group: ["@/shared/ui/*/*"], message: "Shared UI'ya katman barrel'ı üzerinden eriş: @/shared/ui." },
            { group: ["../../*"], message: "Derin relatif import yerine @/ alias'ını kullan." },
          ],
        },
      ],
    },
  },
  {
    files: ["*.config.ts"],
    languageOptions: { globals: globals.node },
  },
]);
