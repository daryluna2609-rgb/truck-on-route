import { createHmac } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { bd, dbFalsa, levantar } from "./apoyo.js";

vi.mock("../src/db.js", async () => (await import("./apoyo.js")).dbFalsa);

const { hashContrasena } = await import("../src/auth.js");
const { config } = await import("../src/config.js");

let app: Awaited<ReturnType<typeof levantar>>;
beforeAll(async () => (app = await levantar()));
afterAll(() => app.cerrar());

let hashVecino: string;
beforeAll(async () => (hashVecino = await hashContrasena("vecino1234")));

beforeEach(() => {
  bd.reiniciar();
  bd.cuentas.push(
    { id: "admin-1", correo: "admin@prueba.mx", rol: "admin", hash: hashVecino },
    { id: "vecino-1", correo: "vecino@prueba.mx", rol: "ciudadano", hash: hashVecino },
  );
});

/** Token igual al que firma el servidor, con vencimiento a elección. */
function token(id: string, venceEnMs = 60_000, secreto = config.secreto) {
  const datos = `${id}.${Date.now() + venceEnMs}`;
  return `${datos}.${createHmac("sha256", secreto).update(datos).digest("base64url")}`;
}

describe("rutas de administración", () => {
  it("piden iniciar sesión a quien no tiene sesión", async () => {
    const r = await app.pedir("/api/admin/resumen");
    expect(r.status).toBe(401);
    expect(r.cuerpo.error).toBe("Inicia sesión para continuar.");
  });

  it("rechazan a un ciudadano con 403, aunque conozca la dirección", async () => {
    expect((await app.pedir("/api/admin/resumen", { token: token("vecino-1") })).status).toBe(403);
  });

  it("no escriben nada en la base cuando un ciudadano intenta modificar datos", async () => {
    const r = await app.pedir("/api/admin/colonias", {
      metodo: "POST",
      token: token("vecino-1"),
      datos: { nombre: "Colonia falsa", lat: 20.17, lng: -98.05 },
    });
    expect(r.status).toBe(403);
    expect(bd.escrituras).toEqual([]);
  });

  it("permiten la entrada a un administrador", async () => {
    expect((await app.pedir("/api/admin/resumen", { token: token("admin-1") })).status).toBe(200);
  });

  it("leen el rol de MySQL en cada petición: quitar el rol corta el acceso de inmediato", async () => {
    const t = token("admin-1");
    expect((await app.pedir("/api/admin/resumen", { token: t })).status).toBe(200);
    bd.cuentas[0].rol = "ciudadano";
    expect((await app.pedir("/api/admin/resumen", { token: t })).status).toBe(403);
  });
});

describe("sesiones", () => {
  it("las rutas del ciudadano exigen sesión", async () => {
    expect((await app.pedir("/api/rutas")).status).toBe(401);
    expect((await app.pedir("/api/rutas", { token: token("vecino-1") })).status).toBe(200);
  });

  it("ignoran un token con la firma alterada", async () => {
    const t = token("admin-1", 60_000, "otro-secreto");
    expect((await app.pedir("/api/admin/resumen", { token: t })).status).toBe(401);
  });

  it("ignoran un token vencido", async () => {
    expect((await app.pedir("/api/rutas", { token: token("vecino-1", -1_000) })).status).toBe(401);
  });

  it("ignoran un token de una cuenta que ya no existe", async () => {
    expect((await app.pedir("/api/rutas", { token: token("borrada") })).status).toBe(401);
  });

  it("no permiten cambiar el id del token sin invalidar la firma", async () => {
    const [, vence, firma] = token("vecino-1").split(".");
    expect((await app.pedir("/api/admin/resumen", { token: `admin-1.${vence}.${firma}` })).status).toBe(401);
  });
});

describe("inicio de sesión y registro", () => {
  it("rechaza una contraseña incorrecta con un mensaje en español", async () => {
    const r = await app.pedir("/api/entrar", { metodo: "POST", datos: { correo: "vecino@prueba.mx", contrasena: "mala-clave" } });
    expect(r.status).toBe(401);
    expect(r.cuerpo.error).toBe("Correo o contraseña incorrectos.");
  });

  it("entrega un token válido y nunca el hash de la contraseña", async () => {
    const r = await app.pedir("/api/entrar", { metodo: "POST", datos: { correo: "VECINO@prueba.mx ", contrasena: "vecino1234" } });
    expect(r.status).toBe(200);
    expect(r.cuerpo).toMatchObject({ id: "vecino-1", rol: "ciudadano" });
    expect(r.cuerpo).not.toHaveProperty("hash");
    expect((await app.pedir("/api/rutas", { token: r.cuerpo.token as string })).status).toBe(200);
  });

  it("valida el correo y la longitud de la contraseña al registrarse", async () => {
    expect((await app.pedir("/api/registro", { metodo: "POST", datos: { correo: "no-es-correo", contrasena: "12345678" } })).status).toBe(400);
    expect((await app.pedir("/api/registro", { metodo: "POST", datos: { correo: "nuevo@prueba.mx", contrasena: "corta" } })).status).toBe(400);
  });

  it("todo registro nuevo es ciudadano y guarda la contraseña solo como hash", async () => {
    const r = await app.pedir("/api/registro", {
      metodo: "POST",
      datos: { correo: "nuevo@prueba.mx", contrasena: "clave-segura", rol: "admin" },
    });
    expect(r.status).toBe(201);
    expect(r.cuerpo.rol).toBe("ciudadano");
    const alta = bd.escrituras.find((e) => e.sql.startsWith("INSERT INTO cuentas"))!;
    expect(alta.sql).not.toMatch(/rol/);
    expect(alta.params).not.toContain("clave-segura");
    expect(String(alta.params[2])).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
  });
});
