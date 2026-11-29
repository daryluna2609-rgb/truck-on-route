import { describe, expect, it } from "vitest";
import { estadoOperativo } from "./estado";

const AHORA = new Date("2026-10-22T13:00:00Z");
const base = { active: true, routeId: "r1", activeTripId: null };

describe("estadoOperativo", () => {
  it("desactivado tiene prioridad", () => {
    expect(estadoOperativo({ ...base, active: false, activeTripId: "t" }, AHORA, AHORA)).toBe("inactivo");
  });

  it("en recorrido con ubicación reciente", () => {
    const hace30s = new Date(AHORA.getTime() - 30_000);
    expect(estadoOperativo({ ...base, activeTripId: "t" }, hace30s, AHORA)).toBe("en-recorrido");
  });

  it("sin señal si no hay ubicación reciente durante el recorrido", () => {
    const hace5min = new Date(AHORA.getTime() - 300_000);
    expect(estadoOperativo({ ...base, activeTripId: "t" }, hace5min, AHORA)).toBe("sin-senal");
    expect(estadoOperativo({ ...base, activeTripId: "t" }, null, AHORA)).toBe("sin-senal");
  });

  it("disponible o sin ruta fuera de recorrido", () => {
    expect(estadoOperativo(base, null, AHORA)).toBe("disponible");
    expect(estadoOperativo({ ...base, routeId: null }, null, AHORA)).toBe("sin-ruta");
  });
});
