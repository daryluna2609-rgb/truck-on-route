import { describe, expect, it } from "vitest";
import { debeAvisar, textoAviso } from "../src/logica/proximidad.js";

describe("debeAvisar", () => {
  it("avisa con ETA ≤ 5 min aunque esté lejos", () => {
    expect(debeAvisar({ minutes: 5, passed: false, meters: 1200 })).toBe(true);
  });

  it("avisa a ≤ 500 m aunque el ETA sea mayor", () => {
    expect(debeAvisar({ minutes: 9, passed: false, meters: 500 })).toBe(true);
  });

  it("no avisa si está lejos y tarda más de 5 min", () => {
    expect(debeAvisar({ minutes: 6, passed: false, meters: 501 })).toBe(false);
  });

  it("no avisa si el camión ya pasó por la colonia", () => {
    expect(debeAvisar({ minutes: 0, passed: true, meters: 80 })).toBe(false);
  });
});

describe("textoAviso", () => {
  it("redacta el aviso en español con ruta, colonia y minutos", () => {
    expect(textoAviso("Centro", "Col. Centro", 4).body).toBe(
      "El camión de la ruta Centro llegará a Col. Centro en aprox. 4 min.",
    );
  });
});
