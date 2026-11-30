import { crearApp } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { cerrarInactivos } from "./gps.js";

try {
  await pool.query("SELECT 1 FROM cuentas LIMIT 1");
} catch (err) {
  console.error(`No se pudo usar MySQL: ${(err as Error).message}\n¿Ya corriste "npm run db:setup"?`);
  process.exit(1);
}

setInterval(() => cerrarInactivos().catch(console.error), 10 * 60_000);
crearApp().listen(config.puerto, () => {
  console.log(`Truck on Route web en http://localhost:${config.puerto}  (MySQL ${config.mysql.host}/${config.mysql.database})`);
});
