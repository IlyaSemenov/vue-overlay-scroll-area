import { defineConfig } from "tsdown"

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  dts: true,
  copy: ["src/style.css", "src/style.d.css.ts"],
  exports: {
    customExports: {
      "./style.css": {
        types: "./dist/style.d.css.ts",
        default: "./dist/style.css",
      },
    },
  },
  publint: true,
  attw: {
    profile: "esm-only",
  },
})
