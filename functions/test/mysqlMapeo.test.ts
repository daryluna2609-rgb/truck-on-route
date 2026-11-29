import { describe, expect, it } from "vitest";
import {
  fecha,
  sentenciaAviso,
  sentenciasCamion,
  sentenciasColonia,
  sentenciasRecorrido,
  sentenciasRuta,
  sentenciasUsuario,
  sentenciaUbicacion,
} from "../src/mysql/mapeo.js";

const ts = (iso: string) => ({ toDate: () => new Date(iso) });

describe("fecha", () => {
  it("convierte Timestamp de Firestore y Date", () => {
    expect(fecha(ts("2026-10-22T13:00:00Z"))?.toISOString()).toBe("2026-10-22T13:00:00.000Z");
    expect(fecha(null)).toBeNull();
    expect(fecha("2026-10-22")).toBeNull();
  });
});

describe("sentenciasColonia", () => {
  it("hace upsert con todas las columnas", () => {
    const [s] = sentenciasColonia("c1", { name: "Centro", location: { lat: 20.1, lng: -98 }, active: true });
    expect(s.sql).toMatch(/^INSERT INTO colonias \(id, nombre, lat, lng, activa\)/);
    expect(s.sql).toMatch(/ON DUPLICATE KEY UPDATE nombre = VALUES\(nombre\)/);
    expect(s.sql).not.toMatch(/id = VALUES\(id\)/);
    expect(s.params).toEqual(["c1", "Centro", 20.1, -98, true]);
  });

  it("borra cuando el documento se elimina", () => {
    expect(sentenciasColonia("c1", null)).toEqual([{ sql: "DELETE FROM colonias WHERE id = ?", params: ["c1"] }]);
  });
});

describe("sentenciasRuta", () => {
  const ruta = {
    name: "Centro",
    coloniaIds: ["b", "a"],
    path: [{ lat: 1, lng: 2 }],
    schedule: { days: [5, 1], startTime: "07:00" },
    truckId: null,
    active: true,
  };

  it("guarda días ordenados, hora y trazo JSON", () => {
    const [s] = sentenciasRuta("r1", ruta);
    expect(s.params).toEqual(["r1", "Centro", "1,5", "07:00:00", '[{"lat":1,"lng":2}]', null, true]);
  });

  it("reemplaza las colonias respetando el orden del recorrido", () => {
    const [, borrar, primera, segunda] = sentenciasRuta("r1", ruta);
    expect(borrar.sql).toBe("DELETE FROM ruta_colonias WHERE ruta_id = ?");
    expect(primera.params).toEqual(["r1", "b", 0]);
    expect(segunda.params).toEqual(["r1", "a", 1]);
  });
});

describe("sentenciasRecorrido y sentenciasCamion", () => {
  it("convierte fechas y nulos", () => {
    const [r] = sentenciasRecorrido("t1", {
      routeId: "r1",
      truckId: "k1",
      routeName: "Centro",
      truckName: "Camión 1",
      status: "finished",
      startedAt: ts("2026-10-22T13:00:00Z"),
      endedAt: ts("2026-10-22T14:00:00Z"),
      endedReason: "auto",
    });
    expect(r.params.slice(5)).toEqual(["finished", new Date("2026-10-22T13:00:00Z"), new Date("2026-10-22T14:00:00Z"), "auto"]);

    const [c] = sentenciasCamion("k1", { name: "Camión 1", plate: "ABC", routeId: null, activeTripId: null, lastSeenAt: null, active: true });
    expect(c.params).toEqual(["k1", "Camión 1", "ABC", null, null, null, true]);
  });
});

describe("sentenciasUsuario", () => {
  it("no guarda datos personales, solo preferencias", () => {
    const [s] = sentenciasUsuario("u1", { coloniaId: "c1", notificationsEnabled: false, fcmTokens: ["secreto"] });
    expect(s.params).toEqual(["u1", "c1", false, null]);
    expect(JSON.stringify(s.params)).not.toContain("secreto");
  });
});

describe("ubicaciones y avisos", () => {
  it("usa INSERT IGNORE para que los reintentos no dupliquen", () => {
    expect(sentenciaUbicacion("t1", "l1", { lat: 20.1, lng: -98, recordedAt: ts("2026-10-22T13:00:00Z") }).sql).toMatch(
      /^INSERT IGNORE INTO ubicaciones/,
    );
    expect(sentenciaAviso("t1", "u1", { coloniaId: "c1" }).sql).toMatch(/^INSERT IGNORE INTO avisos_enviados/);
  });
});
