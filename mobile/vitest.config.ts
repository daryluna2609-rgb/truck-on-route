import { defineConfig } from "vitest/config";

// Solo lógica pura (sin React Native): validación, horarios, frescura, errores.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
