// Herramientas de MySQL para desarrollo:
//   npm run db:setup     crea la base y las tablas (usa MYSQL_ADMIN_USER / MYSQL_ADMIN_PASSWORD)
//   npm run db:check     prueba la conexión con el usuario de la app y cuenta filas por tabla
//   npm run db:backfill  copia a MySQL lo que ya existe en Firestore (los triggers solo ven cambios)
// Lee functions/.env.local y functions/.secret.local.
import { existsSync, readFileSync } from "node:fs";
import mysql from "mysql2/promise";

for (const archivo of [".env.local", ".secret.local"]) {
  if (existsSync(archivo)) process.loadEnvFile(archivo);
}

const host = process.env.MYSQL_HOST ?? "127.0.0.1";
const port = Number(process.env.MYSQL_PORT ?? 3306);
const database = process.env.MYSQL_DATABASE ?? "truck_on_rute";
const TABLAS = ["colonias", "rutas", "ruta_colonias", "camiones", "recorridos", "ubicaciones", "avisos_enviados", "usuarios"];

function conexionApp() {
  if (!process.env.MYSQL_PASSWORD) {
    throw new Error("Falta MYSQL_PASSWORD en functions/.secret.local");
  }
  return mysql.createConnection({
    host,
    port,
    user: process.env.MYSQL_USER ?? "truck_app",
    password: process.env.MYSQL_PASSWORD,
    database,
    timezone: "Z",
  });
}

async function setup() {
  const user = process.env.MYSQL_ADMIN_USER ?? "root";
  const password = process.env.MYSQL_ADMIN_PASSWORD;
  if (!password) throw new Error("Define MYSQL_ADMIN_PASSWORD en functions/.secret.local para crear la base.");
  const conn = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
  await conn.query(readFileSync("../database/mysql/schema.sql", "utf8"));

  const appPassword = process.env.MYSQL_PASSWORD;
  if (!appPassword) throw new Error("Define MYSQL_PASSWORD (usuario de la app) en functions/.secret.local.");
  const appUser = process.env.MYSQL_USER ?? "truck_app";
  await conn.query("CREATE USER IF NOT EXISTS ?@'%' IDENTIFIED BY ?", [appUser, appPassword]);
  await conn.query("ALTER USER ?@'%' IDENTIFIED BY ?", [appUser, appPassword]);
  await conn.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ${database}.* TO ?@'%'`, [appUser]);
  await conn.end();
  console.log(`Base "${database}" y usuario "${appUser}" listos en ${host}:${port}.`);
}

async function check() {
  const conn = await conexionApp();
  const [[{ version }]] = (await conn.query("SELECT VERSION() AS version")) as unknown as [[{ version: string }]];
  console.log(`Conectado a MySQL ${version} en ${host}:${port}/${database}`);
  for (const t of TABLAS) {
    const [[{ n }]] = (await conn.query(`SELECT COUNT(*) AS n FROM ${t}`)) as unknown as [[{ n: number }]];
    console.log(`  ${t.padEnd(16)} ${n}`);
  }
  await conn.end();
}

async function backfill() {
  process.env.GCLOUD_PROJECT ??= "demo-truck-on-rute";
  const { db } = await import("../src/firebase.js");
  const m = await import("../src/mysql/mapeo.js");
  const conn = await conexionApp();

  const correr = async (sentencias: { sql: string; params: unknown[] }[]) => {
    for (const s of sentencias) await conn.query(s.sql, s.params);
  };
  const colecciones: [string, (id: string, d: Record<string, unknown>) => { sql: string; params: unknown[] }[]][] = [
    ["colonias", m.sentenciasColonia],
    ["routes", m.sentenciasRuta],
    ["trucks", m.sentenciasCamion],
    ["trips", m.sentenciasRecorrido],
    ["users", m.sentenciasUsuario],
  ];
  for (const [nombre, mapear] of colecciones) {
    const snap = await db.collection(nombre).get();
    for (const d of snap.docs) await correr(mapear(d.id, d.data()));
    console.log(`${nombre}: ${snap.size}`);
  }
  const ubicaciones = await db.collectionGroup("locations").get();
  for (const d of ubicaciones.docs) await correr([m.sentenciaUbicacion(d.ref.parent.parent!.id, d.id, d.data())]);
  const avisos = await db.collectionGroup("notified").get();
  for (const d of avisos.docs) await correr([m.sentenciaAviso(d.ref.parent.parent!.id, d.id, d.data())]);
  console.log(`ubicaciones: ${ubicaciones.size} · avisos: ${avisos.size}`);
  await conn.end();
}

const comandos: Record<string, () => Promise<void>> = { setup, check, backfill };
const comando = comandos[process.argv[2] ?? ""];
if (!comando) {
  console.error("Uso: tsx scripts/mysql.ts setup|check|backfill");
  process.exit(1);
}
try {
  await comando();
} catch (err) {
  console.error(`Error: ${(err as Error).message}`);
  process.exit(1);
}
