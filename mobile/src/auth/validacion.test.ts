import { describe, expect, it } from "vitest";
import { errorTelefono, sinErrores, validarInicio, validarRegistro } from "./validacion";

describe("validarInicio", () => {
  it("acepta correo y contraseña", () => {
    expect(sinErrores(validarInicio(" ana@correo.com ", "x"))).toBe(true);
  });

  it("pide un correo válido y la contraseña", () => {
    expect(validarInicio("ana@", "")).toEqual({
      correo: expect.any(String),
      contrasena: "Escribe tu contraseña.",
    });
  });
});

describe("validarRegistro", () => {
  it("acepta un registro correcto", () => {
    expect(sinErrores(validarRegistro("ana@correo.com", "12345678", "12345678"))).toBe(true);
  });

  it("exige al menos 8 caracteres", () => {
    expect(validarRegistro("ana@correo.com", "1234567", "1234567").contrasena).toMatch(/8 caracteres/);
  });

  it("exige que la confirmación coincida", () => {
    expect(validarRegistro("ana@correo.com", "12345678", "12345679").confirmacion).toBeDefined();
  });

  it("el teléfono es opcional, pero si se escribe debe tener 10 dígitos", () => {
    expect(sinErrores(validarRegistro("ana@correo.com", "12345678", "12345678", ""))).toBe(true);
    expect(sinErrores(validarRegistro("ana@correo.com", "12345678", "12345678", "+52 (776) 123-4567"))).toBe(true);
    expect(validarRegistro("ana@correo.com", "12345678", "12345678", "12345").telefono).toMatch(/10 dígitos/);
  });
});

describe("errorTelefono", () => {
  it("acepta 10 dígitos con o sin formato y rechaza lo demás", () => {
    expect(errorTelefono("7761234567")).toBeUndefined();
    expect(errorTelefono("776 123 45 67")).toBeUndefined();
    expect(errorTelefono("776-abc-4567")).toBeDefined();
    expect(errorTelefono("77612345678")).toBeDefined();
  });
});
