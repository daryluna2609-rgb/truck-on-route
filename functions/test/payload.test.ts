import { describe, expect, it } from "vitest";
import { extraerBearer, generarToken, hashToken } from "../src/camiones/deviceToken.js";
import { validarPayload } from "../src/ubicacion/payload.js";
import { estaInactivo } from "../src/recorridos/inactividad.js";

const AHORA = new Date("2026-10-22T13:00:00Z");

describe("validarPayload", () => {
  it("acepta coordenadas del municipio y usa la hora de recepción por defecto", () => {
    expect(validarPayload({ lat: 20.1753, lng: -98.0525 }, AHORA)).toEqual({
      ok: true,
      value: { lat: 20.1753, lng: -98.0525, recordedAt: AHORA },
    });
  });

  it("respeta recordedAt cuando es válido", () => {
    const r = validarPayload({ lat: 20.17, lng: -98.05, recordedAt: "2026-10-22T12:59:30Z" }, AHORA);
    expect(r.ok && r.value.recordedAt.toISOString()).toBe("2026-10-22T12:59:30.000Z");
  });

  it.each([null, "texto", {}, { lat: "20", lng: -98 }, { lat: 20.17, lng: NaN }, { lat: 20.17, lng: -98.05, recordedAt: "ayer" }])(
    "rechaza con 400 el payload inválido %j",
    (body) => {
      expect(validarPayload(body, AHORA)).toMatchObject({ ok: false, status: 400 });
    },
  );

  it("rechaza con 422 coordenadas fuera del municipio", () => {
    expect(validarPayload({ lat: 19.43, lng: -99.13 }, AHORA)).toMatchObject({ status: 422 });
  });

  it("rechaza con 422 una hora más de 60 s en el futuro", () => {
    const r = validarPayload({ lat: 20.17, lng: -98.05, recordedAt: "2026-10-22T13:05:00Z" }, AHORA);
    expect(r).toMatchObject({ status: 422 });
  });
});

describe("token de dispositivo", () => {
  it("genera tokens de 64 caracteres hex distintos", () => {
    const a = generarToken();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(generarToken()).not.toBe(a);
  });

  it("el hash es estable y no revela el token", () => {
    const t = generarToken();
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toContain(t);
  });

  it("extrae el token del encabezado Bearer", () => {
    const t = generarToken();
    expect(extraerBearer(`Bearer ${t}`)).toBe(t);
    expect(extraerBearer(undefined)).toBeNull();
    expect(extraerBearer("Basic abc")).toBeNull();
    expect(extraerBearer("Bearer corto")).toBeNull();
  });
});

describe("estaInactivo", () => {
  it("cierra tras más de 12 h sin actividad", () => {
    expect(estaInactivo(new Date("2026-10-22T00:59:00Z"), AHORA)).toBe(true);
    expect(estaInactivo(new Date("2026-10-22T01:30:00Z"), AHORA)).toBe(false);
  });
});
