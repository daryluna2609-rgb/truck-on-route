import express, { type NextFunction, type Request, type Response } from "express";
import { admin } from "./admin.js";
import { cargarSesion } from "./auth.js";
import { ciudadano } from "./ciudadano.js";
import { config } from "./config.js";
import { gps } from "./gps.js";

/** Arma la aplicación sin conectarse ni escuchar; así las pruebas la usan con una base simulada. */
export function crearApp() {
  const app = express();
  app.use(express.json({ limit: "200kb" }));

  app.use("/api/gps", gps);
  app.use("/api", cargarSesion);
  app.use("/api/admin", admin);
  app.use("/api", ciudadano);
  app.use("/api", (_req, res) => res.status(404).json({ error: "No encontramos lo que buscas." }));

  app.use(express.static(config.raiz + "public"));
  // Rutas de la página (#/...) siempre sirven index.html.
  app.get("/{*resto}", (_req, res) => res.sendFile(config.raiz + "public/index.html"));

  // Nunca se muestra el error técnico al usuario; queda en la consola del servidor.
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if ((err as { type?: string }).type === "entity.parse.failed") {
      return res.status(400).json({ error: "invalid_payload" });
    }
    console.error(err);
    res.status(500).json({ error: "Algo salió mal en el servidor. Intenta de nuevo en unos minutos." });
  });
  return app;
}
