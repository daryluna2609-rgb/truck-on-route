import { defineSecret, defineString } from "firebase-functions/params";
import mysql from "mysql2/promise";
import type { Sentencia } from "./mapeo.js";

// Configuración: functions/.env.local (emulador) o .env.<proyecto> (producción).
// La contraseña es un secreto: `firebase functions:secrets:set MYSQL_PASSWORD`
// (en el emulador se lee de functions/.secret.local).
export const MYSQL_PASSWORD = defineSecret("MYSQL_PASSWORD");
const MYSQL_HOST = defineString("MYSQL_HOST", { default: "127.0.0.1" });
const MYSQL_PORT = defineString("MYSQL_PORT", { default: "3306" });
const MYSQL_USER = defineString("MYSQL_USER", { default: "truck_app" });
const MYSQL_DATABASE = defineString("MYSQL_DATABASE", { default: "truck_on_rute" });
/** Para Cloud SQL: /cloudsql/<proyecto>:<región>:<instancia>. Vacío = usar host y puerto. */
const MYSQL_SOCKET = defineString("MYSQL_SOCKET", { default: "" });

let pool: mysql.Pool | null = null;

function obtenerPool(): mysql.Pool {
  pool ??= mysql.createPool({
    ...(MYSQL_SOCKET.value()
      ? { socketPath: MYSQL_SOCKET.value() }
      : { host: MYSQL_HOST.value(), port: Number(MYSQL_PORT.value()) }),
    user: MYSQL_USER.value(),
    password: MYSQL_PASSWORD.value(),
    database: MYSQL_DATABASE.value(),
    timezone: "Z",
    connectionLimit: 3,
  });
  return pool;
}

/** Ejecuta las sentencias en una transacción: o se aplican todas o ninguna. */
export async function ejecutar(sentencias: Sentencia[]): Promise<void> {
  if (sentencias.length === 0) return;
  const conn = await obtenerPool().getConnection();
  try {
    await conn.beginTransaction();
    for (const s of sentencias) await conn.query(s.sql, s.params);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
