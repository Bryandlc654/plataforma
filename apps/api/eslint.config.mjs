import js from "@eslint/js";
import tsParser from "@typescript-eslint/parser";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import globals from "globals";

/**
 * ESLint 9 (flat config) para la API. Antes el script usaba `.eslintrc`, que ESLint 9
 * ya no lee por defecto, así que el lint fallaba en CI sin analizar nada.
 */
export default [
  { ignores: ["dist/**", "node_modules/**", "coverage/**"] },
  // No borrar directivas eslint-disable existentes: el repo usa reglas que aquí no
  // están activadas (p. ej. no-console) y `--fix` las eliminaría.
  { linterOptions: { reportUnusedDisableDirectives: "off" } },
  js.configs.recommended,
  {
    files: ["src/**/*.ts", "test/**/*.ts"],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: 2022, sourceType: "module" },
      globals: { ...globals.node, ...globals.jest },
    },
    plugins: { "@typescript-eslint": tsPlugin },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      // La API usa `any` en DTOs dinámicos y utilidades de Prisma a propósito.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-unsafe-function-type": "off",
      "@typescript-eslint/no-namespace": "off",
      "@typescript-eslint/no-this-alias": "off",
      "no-undef": "off",
      // Hay `catch {}` intencionales (limpieza de archivos, validación opcional).
      "no-empty": ["error", { allowEmptyCatch: true }],
      // El BOM (\uFEFF) se limpia dentro de una expresión regular.
      "no-irregular-whitespace": ["error", { skipRegExps: true }],
      // El saneador de PDF elimina caracteres de control a propósito.
      "no-control-regex": "off",
    },
  },
];
