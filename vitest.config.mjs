import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    include: ["verifier/**/*.test.{mjs,jsx}"],
    pool: "threads",
    poolOptions: { threads: { singleThread: true } },
    fileParallelism: false,
    testTimeout: 180000,
    hookTimeout: 180000,
    setupFiles: ["verifier/setup.mjs"],
  },
});
