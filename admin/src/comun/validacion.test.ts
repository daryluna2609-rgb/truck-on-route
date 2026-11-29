import { describe, expect, it } from "vitest";
import { validarCamion, validarColonia, validarRuta } from "./validacion";

const CENTRO = { lat: 20.1753, lng: -98.0525 };

describe("validarColonia", () => {
  it("acepta una colonia válida", () => {
    expect(validarColonia({ name: "Centro", location: CENTRO }, [])).toEqual({});
  });

  it("rechaza nombres duplicados sin importar mayúsculas", () => {
    expect(validarColonia({ name: " centro ", location: CENTRO }, ["Centro"]).name).toMatch(/Ya existe/);
  });

  it("exige el punto y que esté en el municipio", () => {
    expect(validarColonia({ name: "X1", location: null }, []).location).toBeDefined();
    expect(validarColonia({ name: "X1", location: { lat: 19.4, lng: -99.1 } }, []).location).toMatch(
      /fuera/,
    );
  });
});

describe("validarRuta", () => {
  const valida = {
    name: "Centro",
    coloniaIds: ["c1"],
    path: [CENTRO, { lat: 20.18, lng: -98.05 }],
    days: [1, 3, 5],
    startTime: "07:00",
  };

  it("acepta una ruta válida", () => {
    expect(validarRuta(valida)).toEqual({});
  });

  it("exige colonias, trazo, días y hora válida", () => {
    const e = validarRuta({ ...valida, coloniaIds: [], path: [CENTRO], days: [], startTime: "7am" });
    expect(Object.keys(e).sort()).toEqual(["coloniaIds", "days", "path", "startTime"]);
  });
});

describe("validarCamion", () => {
  it("exige nombre y placas", () => {
    expect(Object.keys(validarCamion({ name: "", plate: " " }))).toEqual(["name", "plate"]);
  });
});
