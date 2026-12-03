import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Configuración en web/.env (ver .env.example); las variables de entorno del sistema tienen prioridad.
const raiz = fileURLToPath(new URL("../", import.meta.url));
if (existsSync(raiz + ".env")) process.loadEnvFile(raiz + ".env");

export const config = {
  // En Railway se pueden usar las variables del servicio MySQL (MYSQLHOST, MYSQLPORT…) como respaldo.
  mysql: {
    host: process.env.MYSQL_HOST ?? process.env.MYSQLHOST ?? "127.0.0.1",
    port: Number(process.env.MYSQL_PORT ?? process.env.MYSQLPORT ?? 3306),
    user: process.env.MYSQL_USER ?? "truck_app",
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE ?? "truck_on_rute",
  },
  admin: {
    user: process.env.MYSQL_ADMIN_USER ?? process.env.MYSQLUSER ?? "root",
    password: process.env.MYSQL_ADMIN_PASSWORD ?? process.env.MYSQLPASSWORD ?? "",
  },
  // Sin secreto propio se deriva uno de la contraseña de MySQL: estable entre reinicios.
  secreto: process.env.SESION_SECRETO || `truck-${process.env.MYSQL_PASSWORD ?? ""}`,
  // Railway (y otros hostings) asignan el puerto en PORT.
  puerto: Number(process.env.PORT ?? process.env.PUERTO ?? 3000),
  raiz,
};
