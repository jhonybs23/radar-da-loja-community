import js from "@eslint/js";
import globals from "globals";
export default [
  { ignores: ["dist/**", "data/**"] },
  js.configs.recommended,
  { languageOptions: { globals: globals.node } },
  { files: ["web/*.js"], languageOptions: { globals: globals.browser } },
];
