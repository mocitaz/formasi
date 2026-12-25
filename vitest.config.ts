import { defineConfig } from "vitest/config";
import os from "node:os";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    include: ["tests/**/*.test.ts"],
    // Jejak aktivitas dari tes tidak boleh masuk ke data lokal
    env: { ACTIVITY_FILE: path.join(os.tmpdir(), `formasi-activity-test-${process.pid}.json`) },
  },
});
