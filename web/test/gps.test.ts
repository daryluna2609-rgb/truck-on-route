import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { EtaColonia } from "../src/logica/tipos.js";
import { bd, levantar } from "./apoyo.js";

vi.mock("../src/db.js", async () => (await import("./apoyo.js")).dbFalsa);
vi.mock("../src/push.js", () => ({ enviarPush: vi.fn(async () => {}) }));

// El ETA se prueba aparte (eta.test.ts); aquí se fija para decidir si el camión está cerca.
let etas: Record<string, EtaColonia> = {};
vi.mock("../src/datos.js", async (original) => ({
  ...(await original<typeof import("../src/datos.js")>()),
  enVivo: vi.fn(async () => ({ activo: true, etas })),
}));

const { enviarPush } = await import("../src/push.js");
const { hashToken } = await import("../src/admin.js");

const TOKEN = "a".repeat(64);
const EN_HUAUCHINANGO = { lat: 20.1753, lng: -98.0525 };
const CERCA: EtaColonia = { minutes: 3, passed: false, meters: 400 };
const LEJOS: EtaColonia = { minutes: 20, passed: false, meters: 4000 };

let app: Awaited<ReturnType<typeof levantar>>;
beforeAll(async () => (app = await levantar()));
afterAll(() => app.cerrar());

beforeEach(() => {
  bd.reiniciar();
  vi.mocked(enviarPush).mockClear();
  etas = { centro: CERCA };
  bd.camiones.push({ id: "camion-1", tokenHash: hashToken(TOKEN), activo: 1, ruta_id: "ruta-1", recorrido_activo: "rec-1" });
  bd.vecinosPorColonia = { centro: [{ id: "vecino-1", colonia: "Centro", ruta: "Ruta 1" }] };
});

const enviar = (datos: unknown, token: string | null = TOKEN) =>
  app.pedir("/api/gps/ubicacion", { metodo: "POST", datos, token: token ?? undefined });

describe("POST /api/gps/ubicacion: quién puede enviar", () => {
  it("rechaza datos sin token de camión", async () => {
    expect((await enviar(EN_HUAUCHINANGO, null)).status).toBe(401);
  });

  it("rechaza un token que no pertenece a ningún camión", async () => {
    expect((await enviar(EN_HUAUCHINANGO, "b".repeat(64))).status).toBe(401);
  });

  it("rechaza un camión desactivado", async () => {
    bd.camiones[0].activo = 0;
    expect((await enviar(EN_HUAUCHINANGO)).status).toBe(401);
  });

  it("responde 409 si el camión no tiene un recorrido activo y no guarda nada", async () => {
    bd.camiones[0].recorrido_activo = null;
    const r = await enviar(EN_HUAUCHINANGO);
    expect(r).toMatchObject({ status: 409, cuerpo: { error: "no_active_trip" } });
    expect(bd.escrituras).toEqual([]);
  });

  it("no acepta una sesión de usuario en lugar del token del camión", async () => {
    expect((await enviar(EN_HUAUCHINANGO, "vecino-1.9999999999999.firma")).status).toBe(401);
  });
});

describe("POST /api/gps/ubicacion: validación", () => {
  it("rechaza con 400 un payload sin coordenadas", async () => {
    expect((await enviar({ lat: "x" })).status).toBe(400);
  });

  it("rechaza con 400 un JSON mal formado sin mostrar el error técnico", async () => {
    const r = await app.pedir("/api/gps/ubicacion", { metodo: "POST", token: TOKEN, cuerpo: "{lat:" });
    expect(r).toMatchObject({ status: 400, cuerpo: { error: "invalid_payload" } });
  });

  it("rechaza con 422 una ubicación fuera del municipio", async () => {
    expect((await enviar({ lat: 19.43, lng: -99.13 })).status).toBe(422);
  });
});

describe("POST /api/gps/ubicacion: registro y avisos", () => {
  it("guarda la ubicación en el recorrido activo y responde 202", async () => {
    const r = await enviar(EN_HUAUCHINANGO);
    expect(r.status).toBe(202);
    const insert = bd.escrituras.find((e) => e.sql.startsWith("INSERT INTO ubicaciones"))!;
    expect(insert.params.slice(1, 4)).toEqual(["rec-1", EN_HUAUCHINANGO.lat, EN_HUAUCHINANGO.lng]);
  });

  it("avisa una sola vez por recorrido y usuario aunque el camión siga cerca", async () => {
    expect((await enviar(EN_HUAUCHINANGO)).cuerpo.avisos).toBe(1);
    expect((await enviar(EN_HUAUCHINANGO)).cuerpo.avisos).toBe(0);
    expect(enviarPush).toHaveBeenCalledTimes(1);
    expect(enviarPush).toHaveBeenCalledWith("vecino-1", expect.objectContaining({ title: "El camión está cerca" }));
  });

  it("vuelve a avisar al mismo vecino en un recorrido distinto", async () => {
    await enviar(EN_HUAUCHINANGO);
    bd.camiones[0].recorrido_activo = "rec-2";
    expect((await enviar(EN_HUAUCHINANGO)).cuerpo.avisos).toBe(1);
  });

  it("no avisa mientras el camión está lejos", async () => {
    etas = { centro: LEJOS };
    expect((await enviar(EN_HUAUCHINANGO)).cuerpo.avisos).toBe(0);
    expect(enviarPush).not.toHaveBeenCalled();
  });

  it("registra el aviso antes de enviarlo, así queda aunque el push falle", async () => {
    vi.mocked(enviarPush).mockRejectedValueOnce(new Error("sin internet"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await enviar(EN_HUAUCHINANGO)).status).toBe(202);
    expect(bd.avisados.has("rec-1:vecino-1")).toBe(true);
    error.mockRestore();
  });
});
