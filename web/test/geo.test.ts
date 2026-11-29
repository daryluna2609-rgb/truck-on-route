import { describe, expect, it } from "vitest";
import { dentroDelMunicipio, distanciaMetros, proyectarEnTrazo } from "../src/logica/geo.js";

const CENTRO = { lat: 20.1753, lng: -98.0525 };

describe("distanciaMetros", () => {
  it("es 0 para el mismo punto", () => {
    expect(distanciaMetros(CENTRO, CENTRO)).toBe(0);
  });

  it("mide ~111 m por milésima de grado de latitud", () => {
    const d = distanciaMetros(CENTRO, { lat: CENTRO.lat + 0.001, lng: CENTRO.lng });
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(112);
  });
});

describe("dentroDelMunicipio", () => {
  it("acepta el centro de Huauchinango", () => {
    expect(dentroDelMunicipio(CENTRO)).toBe(true);
  });

  it("rechaza la Ciudad de México", () => {
    expect(dentroDelMunicipio({ lat: 19.4326, lng: -99.1332 })).toBe(false);
  });
});

describe("proyectarEnTrazo", () => {
  // Trazo recto hacia el norte de ~1110 m.
  const trazo = [CENTRO, { lat: CENTRO.lat + 0.01, lng: CENTRO.lng }];

  it("ubica la mitad del trazo a ~555 m del inicio", () => {
    const r = proyectarEnTrazo(trazo, { lat: CENTRO.lat + 0.005, lng: CENTRO.lng });
    expect(r.recorrido).toBeCloseTo(556, -1);
    expect(r.distanciaAlTrazo).toBeLessThan(1);
  });

  it("acota al inicio un punto antes del trazo", () => {
    expect(proyectarEnTrazo(trazo, { lat: CENTRO.lat - 0.002, lng: CENTRO.lng }).recorrido).toBe(0);
  });

  it("mide la distancia lateral al trazo", () => {
    const r = proyectarEnTrazo(trazo, { lat: CENTRO.lat + 0.005, lng: CENTRO.lng + 0.001 });
    expect(r.distanciaAlTrazo).toBeGreaterThan(100);
  });

  it("exige al menos 2 puntos", () => {
    expect(() => proyectarEnTrazo([CENTRO], CENTRO)).toThrow();
  });
});
