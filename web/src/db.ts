import mysql from "mysql2/promise";
import { config } from "./config.js";

export const pool = mysql.createPool({ ...config.mysql, timezone: "Z", connectionLimit: 5 });
// Todo en UTC: así NOW() y las fechas que manda Node coinciden.
pool.on("connection", (c) => void c.query("SET time_zone = '+00:00'"));

export async function filas<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [r] = await pool.query(sql, params);
  return r as T[];
}

export async function fila<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return (await filas<T>(sql, params))[0];
}

export async function ejecutar(sql: string, params: unknown[] = []) {
  const [r] = await pool.query(sql, params);
  return r as mysql.ResultSetHeader;
}

/** Ejecuta `fn` en una transacción: o se aplica todo o nada. */
export async function transaccion<T>(fn: (c: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const r = await fn(c);
    await c.commit();
    return r;
  } catch (err) {
    await c.rollback();
    throw err;
  } finally {
    c.release();
  }
}
