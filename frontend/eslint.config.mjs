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
    // Local build output from `npm run deploy` and `wrangler`.
    ".open-next/**",
    ".wrangler/**",
    // Vendored stageshow kit (MIT, benjitaylor/skills): kept as shipped so it can be updated.
    "src/landing/stageshow/kit/**",
    // Vendored Animate UI (MIT + Commons Clause, animate-ui.com), same reason. Only change: the old
    // @base-ui-components/react import renamed to @base-ui/react.
    "src/components/animate-ui/**",
    "src/hooks/use-auto-height.tsx",
    "src/hooks/use-controlled-state.tsx",
    "src/hooks/use-is-in-view.tsx",
    "src/lib/get-strict-context.tsx",
  ]),
]);

export default eslintConfig;
