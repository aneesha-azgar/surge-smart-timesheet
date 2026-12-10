import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Layer rules (docs/BACKEND.md). They turn the architecture into lint
 * errors, so a PR that reaches around a layer fails CI instead of review.
 */
const layerRules = [
  {
    // Pure business logic: no framework, no I/O, no auth, no storage.
    files: ["lib/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "react", "react-*", "server-only", "../auth/*", "../data/*", "../services/*", "../server/*", "../queries/*"],
              message: "lib/domain stays pure TypeScript. Move this code to lib/services or lib/queries.",
            },
          ],
        },
      ],
    },
  },
  {
    // Components receive view models as props and change data through Server Actions.
    files: ["components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/data/*", "@/lib/services/*", "@/lib/server/dal/*", "@/lib/auth/session"],
              message: "Components get data as props and write through lib/server/actions. See docs/BACKEND.md.",
            },
          ],
        },
      ],
    },
  },
  {
    // Pages read through the DAL and write through Server Actions.
    files: ["app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/services/*", "@/lib/data/store"],
              message: "Pages read through lib/server/dal and write through lib/server/actions. See docs/BACKEND.md.",
            },
          ],
        },
      ],
    },
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...layerRules,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "lib/generated/**",
  ]),
]);

export default eslintConfig;
