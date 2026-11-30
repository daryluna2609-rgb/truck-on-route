// Crea la base, las tablas y el usuario de la app, y carga datos de ejemplo.
// Uso: npm run db:setup   (se puede repetir; no duplica datos)
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { COLONIAS_EJEMPLO, RUTA_EJEMPLO, RUTAS_EJEMPLO } from "./datosEjemplo.js";
import { hashToken } from "../src/admin.js";
import { hashContrasena } from "../src/auth.js";
import { config } from "../src/config.js";

const { host, port, user, password, database } = config.mysql;
if (!config.admin.password) throw new Error("Falta MYSQL_ADMIN_PASSWORD (web/.env).");
if (!password) throw new Error("Falta MYSQL_PASSWORD (web/.env).");

const raiz = config.raiz + "../database/mysql/";
const root = await mysql.createConnection({
  host,
  port,
  user: config.admin.user,
  password: config.admin.password,
  multipleStatements: true,
});
await root.query(readFileSync(raiz + "schema.sql", "utf8"));
await root.query(readFileSync(raiz + "web.sql", "utf8"));
// Bases creadas antes del perfil: agrega las columnas que falten (CREATE TABLE IF NOT EXISTS no lo hace).
for (const [columna, tipo] of [
  ["nombre", "VARCHAR(100) NULL"],
  ["telefono", "VARCHAR(20) NULL"],
]) {
  const [hay] = (await root.query(
    "SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'cuentas' AND COLUMN_NAME = ?",
    [database, columna],
  )) as unknown as [unknown[]];
  if (!hay.length) await root.query(`ALTER TABLE ${database}.cuentas ADD COLUMN ${columna} ${tipo} AFTER rol`);
}
await root.query("CREATE USER IF NOT EXISTS ?@'%' IDENTIFIED BY ?", [user, password]);
await root.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ${database}.* TO ?@'%'`, [user]);
await root.end();
console.log(`Tablas listas en ${host}:${port}/${database}`);

const db = await mysql.createConnection({ host, port, user, password, database, timezone: "Z" });
await db.query("SET time_zone = '+00:00'");

for (const c of COLONIAS_EJEMPLO) {
  await db.query("INSERT IGNORE INTO colonias (id, nombre, lat, lng) VALUES (?, ?, ?, ?)", [
    c.id,
    c.name,
    c.location.lat,
    c.location.lng,
  ]);
}
for (const r of RUTAS_EJEMPLO) {
  await db.query(
    "INSERT IGNORE INTO rutas (id, nombre, dias, hora_inicio, trazo, camion_id) VALUES (?, ?, ?, ?, ?, ?)",
    [r.id, r.name, r.schedule.days.join(","), r.schedule.startTime, JSON.stringify(r.path), r === RUTA_EJEMPLO ? "camion-1" : null],
  );
  for (const [orden, coloniaId] of r.coloniaIds.entries()) {
    await db.query("INSERT IGNORE INTO ruta_colonias (ruta_id, colonia_id, orden) VALUES (?, ?, ?)", [r.id, coloniaId, orden]);
  }
}
await db.query("INSERT IGNORE INTO camiones (id, nombre, placas, ruta_id) VALUES ('camion-1', 'Camión 1', 'PUE-001', ?)", [RUTA_EJEMPLO.id]);

// Token nuevo en cada setup: el anterior deja de servir.
const token = randomBytes(24).toString("base64url");
await db.query(
  "INSERT INTO dispositivos (camion_id, token_hash) VALUES ('camion-1', ?) ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash)",
  [hashToken(token)],
);
writeFileSync(config.raiz + ".secret.local", `CAMION_TOKEN=${token}\n`);

const cuentas = [
  { id: "admin-ejemplo", correo: "admin@truckonrute.test", contrasena: "admin1234", rol: "admin", colonia: null },
  { id: "vecino-ejemplo", correo: "vecino@truckonrute.test", contrasena: "vecino1234", rol: "ciudadano", colonia: "centro" },
];
for (const c of cuentas) {
  const [existe] = (await db.query("SELECT id FROM cuentas WHERE correo = ?", [c.correo])) as unknown as [unknown[]];
  if (existe.length) continue;
  await db.query("INSERT INTO cuentas (id, correo, hash, rol) VALUES (?, ?, ?, ?)", [
    c.id,
    c.correo,
    await hashContrasena(c.contrasena),
    c.rol,
  ]);
  await db.query("INSERT IGNORE INTO usuarios (id, colonia_id, creado) VALUES (?, ?, NOW(3))", [c.id, c.colonia]);
}
await db.end();

console.log(`Datos de ejemplo cargados.
  Administrador: admin@truckonrute.test / admin1234
  Ciudadano:     vecino@truckonrute.test / vecino1234 (colonia Huauchinango Centro)
  Token del GPS de "Camión 1" guardado en web/.secret.local`);
