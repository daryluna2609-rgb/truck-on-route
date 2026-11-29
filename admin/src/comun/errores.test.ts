import { describe, expect, it } from "vitest";
import { MENSAJE_GENERICO, mensajeDeError } from "./errores";

describe("mensajeDeError (panel)", () => {
  it("muestra el mensaje en español de una función callable", () => {
    expect(
      mensajeDeError({ code: "functions/failed-precondition", message: "Este camión ya tiene un recorrido activo." }),
    ).toBe("Este camión ya tiene un recorrido activo.");
  });

  it("no muestra mensajes internos de las funciones", () => {
    expect(mensajeDeError({ code: "functions/internal", message: "INTERNAL" })).toBe(MENSAJE_GENERICO);
  });

  it("traduce el permiso denegado de Firestore", () => {
    expect(mensajeDeError({ code: "permission-denied" })).toMatch(/permiso/);
    expect(mensajeDeError({ code: "firestore/permission-denied" })).toMatch(/permiso/);
  });
});
