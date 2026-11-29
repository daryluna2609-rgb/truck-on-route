// Apoyo para las pruebas del servidor: una base MySQL simulada y la app escuchando en un puerto libre.
import type { AddressInfo } from "node:net";
import { vi } from "vitest";

export interface CuentaFalsa {
  id: string;
  correo: string;
  rol: "ciudadano" | "admin";
  hash: string;
}

export interface CamionFalso {
  id: string;
  tokenHash: string;
  activo: number;
  ruta_id: string | null;
  recorrido_activo: string | null;
}

/** Estado de la base simulada; cada prueba lo reinicia con `bd.reiniciar()`. */
export const bd = {
  cuentas: [] as CuentaFalsa[],
  camiones: [] as CamionFalso[],
  /** Vecinos que esperan aviso en cada colonia. */
  vecinosPorColonia: {} as Record<string, { id: string; colonia: string; ruta: string }[]>,
  avisados: new Set<string>(),
  escrituras: [] as { sql: string; params: unknown[] }[],
  reiniciar() {
    this.cuentas = [];
    this.camiones = [];
    this.vecinosPorColonia = {};
    this.avisados = new Set();
    this.escrituras = [];
  },
};

function consultar(sql: string, params: unknown[]): unknown[] {
  if (/FROM cuentas WHERE id = \?/.test(sql)) {
    return bd.cuentas.filter((c) => c.id === params[0]).map(({ id, correo, rol }) => ({ id, correo, rol }));
  }
  if (/FROM cuentas WHERE correo = \?/.test(sql)) return bd.cuentas.filter((c) => c.correo === params[0]);
  if (/FROM dispositivos/.test(sql)) return bd.camiones.filter((c) => c.tokenHash === params[0]);
  if (/FROM usuarios u JOIN colonias/.test(sql)) {
    const [recorrido, colonia] = params as string[];
    return (bd.vecinosPorColonia[colonia] ?? []).filter((v) => !bd.avisados.has(`${recorrido}:${v.id}`));
  }
  if (/AS camiones/.test(sql)) return [{ camiones: 1, enRecorrido: 0, rutas: 1, colonias: 3 }];
  return [];
}

function escribir(sql: string, params: unknown[]) {
  bd.escrituras.push({ sql, params });
  // Igual que la llave primaria (recorrido, usuario) de avisos_enviados.
  if (/INSERT IGNORE INTO avisos_enviados/.test(sql)) {
    const llave = `${params[0]}:${params[1]}`;
    if (bd.avisados.has(llave)) return { affectedRows: 0 };
    bd.avisados.add(llave);
  }
  return { affectedRows: 1 };
}

/** Sustituto de src/db.js; se usa con `vi.mock("../src/db.js", () => dbFalsa)`. */
export const dbFalsa = {
  pool: { query: vi.fn() },
  filas: vi.fn(async (sql: string, params: unknown[] = []) => consultar(sql, params)),
  fila: vi.fn(async (sql: string, params: unknown[] = []) => consultar(sql, params)[0]),
  ejecutar: vi.fn(async (sql: string, params: unknown[] = []) => escribir(sql, params)),
  transaccion: vi.fn(async (fn: (c: unknown) => Promise<unknown>) =>
    fn({ query: async (sql: string, params: unknown[] = []) => [escribir(sql, params)] }),
  ),
};

/** Levanta la app en un puerto libre y devuelve un `fetch` relativo a ella. */
export async function levantar() {
  const { crearApp } = await import("../src/app.js");
  const servidor = crearApp().listen(0);
  await new Promise((r) => servidor.once("listening", r));
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const pedir = async (ruta: string, opciones: { metodo?: string; datos?: unknown; token?: string; cuerpo?: string } = {}) => {
    const res = await fetch(base + ruta, {
      method: opciones.metodo ?? "GET",
      headers: {
        ...((opciones.datos !== undefined || opciones.cuerpo) && { "Content-Type": "application/json" }),
        ...(opciones.token && { Authorization: `Bearer ${opciones.token}` }),
      },
      body: opciones.cuerpo ?? (opciones.datos !== undefined ? JSON.stringify(opciones.datos) : undefined),
    });
    return { status: res.status, cuerpo: (await res.json().catch(() => null)) as Record<string, unknown> };
  };
  return { pedir, cerrar: () => new Promise((r) => servidor.close(r)) };
}
