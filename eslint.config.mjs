import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const local = {
  rules: {
    "no-comments": {
      meta: {
        type: "problem",
        messages: {
          banned:
            "Remove the comment. Keep only linter directives and license headers.",
        },
      },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              const text = comment.value.trim();
              if (
                /^(eslint(?:-disable(?:-next-line|-line)?)?|biome-ignore|@ts-|prettier-ignore|oxlint|deno-lint|global |exported )/i.test(
                  text,
                )
              ) {
                continue;
              }
              if (
                /SPDX-License-Identifier|Copyright|Licensed under|All rights reserved/.test(
                  text,
                )
              ) {
                continue;
              }
              context.report({ loc: comment.loc, messageId: "banned" });
            }
          },
        };
      },
    },
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { local },
    rules: {
      "local/no-comments": "error",
    },
  },
  globalIgnores([".next/", "out/", "build/", "next-env.d.ts"]),
]);

export default eslintConfig;
