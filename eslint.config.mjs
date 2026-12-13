import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "**/server/*"],
              message: "Components must not import from src/server/.",
            },
          ],
        },
      ],
    },
  },
  {
    // Server Components (with "use server" directive) may import from src/server/
    files: [
      "src/components/account/account-content.tsx",
      "src/components/admin/admin-content.tsx",
      "src/components/auth/login-form-wrapper.tsx",
      "src/components/auth/signup-form-wrapper.tsx",
      "src/components/public/maintenance-banner.tsx",
      "src/components/public/not-found-panel.tsx",
      "src/components/public/static-page.tsx",
      "src/components/admin/dashboard-content.tsx",
    ],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
