import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

// Separate from vite.config.ts: the tests replace the 3D packages with
// stand-ins, so they don't need the edits made to those packages there.
export default defineConfig({
  plugins: [react()],
  // a folder with no .env files, so the real keys in .env.local never load
  envDir: path.resolve(root, "./tests"),
  resolve: {
    alias: { "@": path.resolve(root, "./src") },
  },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    coverage: {
      provider: "v8",
      // everything that ships, including files no test happens to import
      include: ["src/**/*.{ts,tsx}", "netlify/functions/**/*.mts"],
      exclude: ["src/types/**", "src/**/*.d.ts"],
      reporter: ["text", "html"],
      // `npm run test:coverage` fails if any of these drops below 90%
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
});
