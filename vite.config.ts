import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
    {
      name: "workbench-guide",
      apply: "build",
      generateBundle() {
        // 保留离线指南和相对链接，只发布这两个文件。
        for (const fileName of [
          "docs/ui-components/index.html",
          "docs/ui-components/README.md",
        ]) {
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(new URL(fileName, import.meta.url)),
          });
        }
      },
    },
  ],
  server: {
    host: "0.0.0.0",
    proxy: { "/api/video/transcribe": "http://127.0.0.1:8765" },
  },
});
