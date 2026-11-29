import { describe, expect, it } from "vitest";
import { calcularEtas } from "../src/logica/eta.js";

const INICIO = { lat: 20.17, lng: -98.05 };
// Trazo recto al norte de ~2220 m.
const trazo = [INICIO, { lat: INICIO.lat + 0.02, lng: INICIO.lng }];
const colonias = [
  { id: "a", location: { lat: INICIO.lat + 0.005, lng: INICIO.lng } }, // ~555 m
  { id: "b", location: { lat: INICIO.lat + 0.015, lng: INICIO.lng } }, // ~1665 m
];

describe("calcularEtas", () => {
  it("calcula minutos según la distancia restante sobre el trazo a 15 km/h", () => {
    const etas = calcularEtas(trazo, colonias, INICIO);
    // 15 km/h = 250 m/min → 555 m ≈ 3 min, 1665 m ≈ 7 min.
    expect(etas.a).toMatchObject({ minutes: 3, passed: false });
    expect(etas.b).toMatchObject({ minutes: 7, passed: false });
  });

  it("disminuye el ETA conforme el camión avanza", () => {
    const antes = calcularEtas(trazo, colonias, INICIO).b.minutes;
    const despues = calcularEtas(trazo, colonias, { lat: INICIO.lat + 0.01, lng: INICIO.lng }).b.minutes;
    expect(despues).toBeLessThan(antes);
  });

  it("marca como pasada una colonia que quedó atrás", () => {
    const etas = calcularEtas(trazo, colonias, { lat: INICIO.lat + 0.01, lng: INICIO.lng });
    expect(etas.a).toMatchObject({ minutes: 0, passed: true });
  });

  it("no marca pasada una colonia dentro del margen de error del GPS", () => {
    const etas = calcularEtas(trazo, colonias, { lat: INICIO.lat + 0.0053, lng: INICIO.lng });
    expect(etas.a.passed).toBe(false);
  });

  it("incluye la distancia en línea recta en metros", () => {
    expect(calcularEtas(trazo, colonias, INICIO).a.meters).toBeCloseTo(556, -1);
  });

  it("respeta una velocidad promedio distinta", () => {
    expect(calcularEtas(trazo, colonias, INICIO, 30).b.minutes).toBe(4);
  });
});
