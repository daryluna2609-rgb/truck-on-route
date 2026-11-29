import { randomUUID } from "node:crypto";
import { Router } from "express";
import { debeAvisar, textoAviso } from "./logica/proximidad.js";
import type { EtaColonia } from "./logica/tipos.js";
import { enviarPush } from "./push.js";
import { validarPayload } from "./logica/payload.js";
import { estaInactivo } from "./logica/inactividad.js";
import { finalizarRecorrido, hashToken } from "./admin.js";
import { enVivo } from "./datos.js";
import { ejecutar, filas } from "./db.js";

export const gps = Router();

/**
 * Contrato: specs/001-rutas-camion-tiempo-real/contracts/ingest-location.md
 * POST /api/gps/ubicacion  Authorization: Bearer <token del camión>  { lat, lng, recordedAt? }
 */
gps.post("/ubicacion", async (req, res) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  const [camion] = token
    ? await filas<{ id: string; ruta_id: string | null; recorrido_activo: string | null; activo: number }>(
        `SELECT c.id, c.ruta_id, c.recorrido_activo, c.activo FROM dispositivos d JOIN camiones c ON c.id = d.camion_id
         WHERE d.token_hash = ?`,
        [hashToken(token)],
      )
    : [];
  // Datos que no vienen de un camión registrado se rechazan.
  if (!camion || !camion.activo) return res.status(401).json({ error: "unauthorized" });
  if (!camion.recorrido_activo || !camion.ruta_id) return res.status(409).json({ error: "no_active_trip" });

  const r = validarPayload(req.body, new Date());
  if (!r.ok) return res.status(r.status).json({ error: r.error });
  const { lat, lng, recordedAt } = r.value;

  await ejecutar("INSERT INTO ubicaciones (id, recorrido_id, lat, lng, registrada) VALUES (?, ?, ?, ?, ?)", [
    randomUUID(),
    camion.recorrido_activo,
    lat,
    lng,
    recordedAt,
  ]);
  await ejecutar("UPDATE camiones SET ultima_ubicacion = GREATEST(COALESCE(ultima_ubicacion, ?), ?) WHERE id = ?", [
    recordedAt,
    recordedAt,
    camion.id,
  ]);
  const avisos = await avisarCercania(camion.ruta_id, camion.recorrido_activo);
  res.status(202).json({ ok: true, avisos });
});

/** Registra un aviso por usuario y recorrido para cada colonia a la que el camión ya está cerca. */
async function avisarCercania(rutaId: string, recorridoId: string): Promise<number> {
  const vivo = await enVivo(rutaId);
  if (!vivo.activo) return 0;
  let total = 0;
  for (const [coloniaId, eta] of Object.entries(vivo.etas) as [string, EtaColonia][]) {
    if (!debeAvisar(eta)) continue;
    const pendientes = await filas<{ id: string; colonia: string; ruta: string }>(
      `SELECT u.id, c.nombre AS colonia, r.ruta_nombre AS ruta
       FROM usuarios u JOIN colonias c ON c.id = u.colonia_id JOIN recorridos r ON r.id = ?
       LEFT JOIN avisos_enviados a ON a.recorrido_id = r.id AND a.usuario_id = u.id
       WHERE u.colonia_id = ? AND u.notificaciones_activas AND a.usuario_id IS NULL`,
      [recorridoId, coloniaId],
    );
    for (const u of pendientes) {
      // INSERT IGNORE + llave primaria (recorrido, usuario) = nunca dos avisos en el mismo recorrido.
      const r = await ejecutar(
        "INSERT IGNORE INTO avisos_enviados (recorrido_id, usuario_id, colonia_id, enviado) VALUES (?, ?, ?, NOW(3))",
        [recorridoId, u.id, coloniaId],
      );
      if (r.affectedRows === 0) continue;
      total++;
      const texto = textoAviso(u.ruta, u.colonia, eta.minutes);
      enviarPush(u.id, { ...texto, data: { rutaId, recorridoId } }).catch((err) =>
        console.error(`No se pudo enviar la notificación: ${(err as Error).message}`),
      );
    }
  }
  return total;
}

/** Cierra los recorridos que llevan 12 h sin recibir ubicaciones. */
export async function cerrarInactivos() {
  const activos = await filas<{ id: string; ultima: Date }>(
    `SELECT r.id, COALESCE((SELECT MAX(registrada) FROM ubicaciones u WHERE u.recorrido_id = r.id), r.inicio) AS ultima
     FROM recorridos r WHERE estado = 'active'`,
  );
  for (const r of activos) {
    if (estaInactivo(new Date(r.ultima), new Date())) await finalizarRecorrido(r.id, "auto");
  }
}
