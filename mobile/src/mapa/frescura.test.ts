import { describe, expect, it } from "vitest";
import { estadoUbicacion, textoEstado, textoEta } from "./frescura";

const AHORA = new Date(2026, 9, 22, 10, 45, 0);
const hace = (seg: number) => new Date(AHORA.getTime() - seg * 1000);

describe("estadoUbicacion", () => {
  it("considera actual una ubicación de hace 30 s", () => {
    expect(estadoUbicacion(hace(30), AHORA, true)).toEqual({ tipo: "actualizada", hora: "10:44" });
  });

  it("marca no actualizada después de 2 minutos y da la hora", () => {
    expect(estadoUbicacion(hace(121), AHORA, true)).toEqual({
      tipo: "desactualizada",
      hora: "10:42",
      motivo: "sin-senal",
    });
  });

  it("sin internet nunca presenta la posición como actual", () => {
    expect(estadoUbicacion(hace(5), AHORA, false)).toMatchObject({
      tipo: "desactualizada",
      motivo: "sin-internet",
    });
  });

  it("indica cuando aún no hay ubicaciones", () => {
    expect(estadoUbicacion(null, AHORA, true)).toEqual({ tipo: "sin-datos" });
  });
});

describe("textoEstado", () => {
  it("incluye la hora de la última actualización", () => {
    expect(textoEstado(estadoUbicacion(hace(300), AHORA, true))).toBe(
      "Ubicación no actualizada. Última actualización a las 10:40.",
    );
  });
});

describe("textoEta", () => {
  it("expresa los minutos", () => {
    expect(textoEta({ minutes: 12, passed: false, meters: 3000 })).toBe("Llega a tu colonia en aprox. 12 min.");
  });

  it("avisa cuando ya pasó", () => {
    expect(textoEta({ minutes: 0, passed: true, meters: 100 })).toMatch(/ya pasó/);
  });

  it("indica que está llegando", () => {
    expect(textoEta({ minutes: 1, passed: false, meters: 200 })).toMatch(/llegando/);
  });

  it("devuelve null sin ETA", () => {
    expect(textoEta(undefined)).toBeNull();
  });
});
