import { describe, expect, it } from "vitest";
import { avanceRuta } from "./avance";

const COLONIAS = [
  { id: "centro", nombre: "Centro" },
  { id: "morena", nombre: "La Morena" },
  { id: "oriente", nombre: "Oriente" },
];
const eta = (passed: boolean) => ({ minutes: passed ? 0 : 10, passed, meters: 500 });

describe("avanceRuta", () => {
  it("sin recorrido deja el camión al inicio y la primera colonia como próxima", () => {
    expect(avanceRuta(COLONIAS, undefined, "oriente")).toEqual({ camion: 0, miColonia: 1, proxima: COLONIAS[0] });
  });

  it("coloca el camión entre la última colonia por la que pasó y la siguiente", () => {
    const r = avanceRuta(COLONIAS, { centro: eta(true), morena: eta(false), oriente: eta(false) }, "morena");
    expect(r.camion).toBe(0.25);
    expect(r.miColonia).toBe(0.5);
    expect(r.proxima).toEqual(COLONIAS[1]);
  });

  it("al pasar por todas, el camión llega al final y no hay próxima parada", () => {
    const r = avanceRuta(COLONIAS, { centro: eta(true), morena: eta(true), oriente: eta(true) }, null);
    expect(r).toEqual({ camion: 1, miColonia: null, proxima: null });
  });

  it("si la ruta no pasa por la colonia del usuario no marca su posición", () => {
    expect(avanceRuta(COLONIAS, {}, "otra").miColonia).toBeNull();
  });

  it("con una sola colonia la coloca al final de la barra", () => {
    expect(avanceRuta([COLONIAS[0]], {}, "centro").miColonia).toBe(1);
  });
});
