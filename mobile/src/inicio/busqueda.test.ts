import { describe, expect, it } from "vitest";
import { filtrarColonias, normalizar } from "./busqueda";

const COLONIAS = [
  { id: "1", nombre: "El Paraíso", lat: 0, lng: 0 },
  { id: "2", nombre: "Pueblo Nuevo", lat: 0, lng: 0 },
  { id: "3", nombre: "Centro", lat: 0, lng: 0 },
];

describe("buscador de colonias", () => {
  it("ignora acentos y mayúsculas", () => {
    expect(normalizar("  El PARAÍSO ")).toBe("el paraiso");
    expect(filtrarColonias(COLONIAS, "paraiso").map((c) => c.id)).toEqual(["1"]);
    expect(filtrarColonias(COLONIAS, "PUEBLO").map((c) => c.id)).toEqual(["2"]);
  });

  it("no sugiere nada con la búsqueda vacía", () => {
    expect(filtrarColonias(COLONIAS, "   ")).toEqual([]);
  });

  it("limita el número de sugerencias", () => {
    expect(filtrarColonias(COLONIAS, "e", 2)).toHaveLength(2);
  });
});
