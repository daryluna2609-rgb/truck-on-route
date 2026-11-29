import { describe, expect, it } from "vitest";
import { MENSAJE_GENERICO, mensajeDeError } from "./errores";

class ErrorApi extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

describe("mensajeDeError", () => {
  it("muestra el mensaje que preparó el servidor", () => {
    expect(mensajeDeError(new ErrorApi("Correo o contraseña incorrectos.", 401))).toBe("Correo o contraseña incorrectos.");
  });

  it.each([new Error("TypeError: undefined is not a function"), null, "x", { code: 500 }])(
    "nunca muestra detalles técnicos (%s)",
    (err) => {
      expect(mensajeDeError(err)).toBe(MENSAJE_GENERICO);
    },
  );
});
