import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Base path for GitHub Pages project site: https://<user>.github.io/alphadesk/
// Overridable via BASE_PATH env (e.g. "/" for local/other hosts).
const base = process.env.BASE_PATH ?? "/alphadesk/";

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 1200,
  },
});
