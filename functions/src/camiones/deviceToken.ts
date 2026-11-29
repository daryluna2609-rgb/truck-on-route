import { createHash, randomBytes } from "node:crypto";

export function generarToken(): string {
  return randomBytes(32).toString("hex");
}

/** Solo se guarda el hash; el token en claro se muestra una vez al administrador. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function extraerBearer(header: string | undefined): string | null {
  const m = header?.match(/^Bearer\s+([0-9a-f]{64})$/i);
  return m ? m[1].toLowerCase() : null;
}
