import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextFunction, Request, Response } from "express";
import { config } from "./config.js";
import { fila } from "./db.js";

const scryptAsync = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const COOKIE = "sesion";
const DURACION_MS = 30 * 24 * 3_600_000;

export interface Sesion {
  id: string;
  correo: string;
  rol: "ciudadano" | "admin";
  /** Para saludar al usuario en la app; puede ser null. */
  nombre?: string | null;
}

declare module "express-serve-static-core" {
  interface Request {
    sesion?: Sesion;
  }
}

export async function hashContrasena(contrasena: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await scryptAsync(contrasena, sal, 64)).toString("hex")}`;
}

export async function verificarContrasena(contrasena: string, guardado: string): Promise<boolean> {
  const [sal, hash] = guardado.split(":");
  const calculado = await scryptAsync(contrasena, Buffer.from(sal, "hex"), 64);
  return timingSafeEqual(calculado, Buffer.from(hash, "hex"));
}

const firmar = (datos: string) => createHmac("sha256", config.secreto).update(datos).digest("base64url");

/**
 * La página web usa la cookie; la app móvil guarda el mismo token y lo manda como
 * `Authorization: Bearer <token>`. Devuelve el token.
 */
export function abrirSesion(res: Response, id: string): string {
  const datos = `${id}.${Date.now() + DURACION_MS}`;
  const token = `${datos}.${firmar(datos)}`;
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", maxAge: DURACION_MS });
  return token;
}

export function cerrarSesion(res: Response) {
  res.clearCookie(COOKIE);
}

function leerCookie(req: Request): string | undefined {
  const par = req.headers.cookie?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return par && decodeURIComponent(par.slice(COOKIE.length + 1));
}

/** Carga la sesión si el token es válido. El rol se lee de MySQL en cada petición. */
export async function cargarSesion(req: Request, _res: Response, next: NextFunction) {
  const valor = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? leerCookie(req);
  const partes = valor?.split(".");
  if (partes?.length === 3) {
    const [id, vence, firma] = partes;
    const esperada = firmar(`${id}.${vence}`);
    if (firma.length === esperada.length && timingSafeEqual(Buffer.from(firma), Buffer.from(esperada)) && Number(vence) > Date.now()) {
      req.sesion = await fila<Sesion>("SELECT id, correo, rol, nombre FROM cuentas WHERE id = ?", [id]);
    }
  }
  next();
}

export function requiereSesion(req: Request, res: Response, next: NextFunction) {
  if (!req.sesion) return res.status(401).json({ error: "Inicia sesión para continuar." });
  next();
}

/** La validación de rol vive en el servidor: ocultar botones en la página no basta. */
export function requiereAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.sesion) return res.status(401).json({ error: "Inicia sesión para continuar." });
  if (req.sesion.rol !== "admin") return res.status(403).json({ error: "Solo un administrador puede hacer esto." });
  next();
}
