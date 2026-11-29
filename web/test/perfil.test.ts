import { describe, expect, it } from "vitest";
import { NOMBRE_MAX, validarPerfil } from "../src/logica/perfil.js";

describe("validarPerfil", () => {
  it("acepta nombre y teléfono y deja solo los 10 dígitos", () => {
    expect(validarPerfil({ nombre: "  María   López ", telefono: "+52 (776) 123-4567" })).toEqual({
      ok: true,
      value: { nombre: "María López", telefono: "7761234567" },
    });
  });

  it("guarda null cuando los campos vienen vacíos o no vienen", () => {
    expect(validarPerfil({ nombre: "  ", telefono: "" })).toEqual({ ok: true, value: { nombre: null, telefono: null } });
    expect(validarPerfil(undefined)).toEqual({ ok: true, value: { nombre: null, telefono: null } });
  });

  it("rechaza teléfonos que no tienen 10 dígitos", () => {
    expect(validarPerfil({ telefono: "12345" }).ok).toBe(false);
    expect(validarPerfil({ telefono: "77612345678" }).ok).toBe(false);
    expect(validarPerfil({ telefono: "776abc4567" }).ok).toBe(false);
  });

  it("rechaza nombres demasiado largos", () => {
    expect(validarPerfil({ nombre: "a".repeat(NOMBRE_MAX + 1) }).ok).toBe(false);
    expect(validarPerfil({ nombre: "a".repeat(NOMBRE_MAX) }).ok).toBe(true);
  });
});
