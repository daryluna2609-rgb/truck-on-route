import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Router, type Response } from "express";
import type { LatLng } from "./logica/tipos.js";
import { requiereAdmin } from "./auth.js";
import { coloniaPublica, enVivo, rutaCompleta, type ColoniaDb, type RutaDb } from "./datos.js";
import { ejecutar, fila, filas, transaccion } from "./db.js";

export const admin = Router();
admin.use(requiereAdmin);

const malo = (res: Response, error: string) => res.status(400).json({ error });
const esPunto = (p: unknown): p is LatLng =>
  typeof p === "object" && p !== null && Number.isFinite((p as LatLng).lat) && Number.isFinite((p as LatLng).lng);

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

// ---------- Panel general ----------

admin.get("/resumen", async (_req, res) => {
  const [r] = await filas<Record<string, number>>(
    `SELECT
       (SELECT COUNT(*) FROM camiones WHERE activo) AS camiones,
       (SELECT COUNT(*) FROM recorridos WHERE estado = 'active') AS enRecorrido,
       (SELECT COUNT(*) FROM rutas WHERE activa) AS rutas,
       (SELECT COUNT(*) FROM colonias WHERE activa) AS colonias,
       (SELECT COUNT(*) FROM cuentas WHERE rol = 'ciudadano') AS ciudadanos,
       (SELECT COUNT(*) FROM usuarios WHERE notificaciones_activas AND colonia_id IS NOT NULL) AS conAvisos,
       (SELECT COUNT(*) FROM avisos_enviados WHERE enviado >= UTC_DATE()) AS avisosHoy,
       (SELECT COUNT(*) FROM recorridos WHERE inicio >= UTC_DATE()) AS recorridosHoy`,
  );
  res.json(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)])));
});

/** Todos los recorridos activos con la última ubicación y el trazo, para el mapa general. */
admin.get("/en-vivo", async (_req, res) => {
  const activos = await filas<{ ruta_id: string }>("SELECT DISTINCT ruta_id FROM recorridos WHERE estado = 'active'");
  const rutas = await filas<RutaDb>("SELECT * FROM rutas WHERE activa");
  res.json({
    rutas: rutas.map((r) => ({ id: r.id, nombre: r.nombre, trazo: r.trazo })),
    camiones: (await Promise.all(activos.map(async (a) => ({ rutaId: a.ruta_id, ...(await enVivo(a.ruta_id)) })))).filter(
      (v) => v.activo,
    ),
  });
});

// ---------- Colonias ----------

admin.get("/colonias", async (_req, res) => {
  res.json((await filas<ColoniaDb>("SELECT * FROM colonias ORDER BY nombre")).map(coloniaPublica));
});

async function guardarColonia(id: string, body: Record<string, unknown>, res: Response) {
  const nombre = String(body.nombre ?? "").trim();
  if (!nombre || nombre.length > 80) return malo(res, "Escribe el nombre de la colonia (máximo 80 letras).");
  if (!esPunto(body)) return malo(res, "Marca la ubicación de la colonia en el mapa.");
  await ejecutar(
    `INSERT INTO colonias (id, nombre, lat, lng, activa) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), lat = VALUES(lat), lng = VALUES(lng), activa = VALUES(activa)`,
    [id, nombre, body.lat, body.lng, body.activa !== false],
  );
  res.json({ id });
}

admin.post("/colonias", (req, res) => guardarColonia(randomUUID(), req.body ?? {}, res));
admin.put("/colonias/:id", (req, res) => guardarColonia(req.params.id, req.body ?? {}, res));

// ---------- Rutas ----------

admin.get("/rutas", async (_req, res) => {
  const rs = await filas<RutaDb>("SELECT * FROM rutas ORDER BY nombre");
  res.json(await Promise.all(rs.map(rutaCompleta)));
});

async function guardarRuta(id: string, body: Record<string, unknown>, res: Response) {
  const nombre = String(body.nombre ?? "").trim();
  const dias = Array.isArray(body.dias)
    ? [...new Set(body.dias.map(Number))].filter((d) => d >= 1 && d <= 7).sort()
    : [];
  const hora = String(body.horaInicio ?? "");
  const coloniaIds = Array.isArray(body.coloniaIds) ? body.coloniaIds.map(String) : [];
  const trazo = Array.isArray(body.trazo) ? body.trazo.filter(esPunto).map((p) => ({ lat: p.lat, lng: p.lng })) : [];

  if (!nombre || nombre.length > 80) return malo(res, "Escribe el nombre de la ruta (máximo 80 letras).");
  if (dias.length === 0) return malo(res, "Elige al menos un día de recolección.");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return malo(res, "Escribe la hora de inicio, por ejemplo 07:00.");
  if (coloniaIds.length === 0) return malo(res, "Elige al menos una colonia.");
  if (trazo.length < 2) return malo(res, "Dibuja el recorrido en el mapa con al menos 2 puntos.");

  await transaccion(async (c) => {
    await c.query(
      `INSERT INTO rutas (id, nombre, dias, hora_inicio, trazo, activa) VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), dias = VALUES(dias), hora_inicio = VALUES(hora_inicio),
         trazo = VALUES(trazo), activa = VALUES(activa)`,
      [id, nombre, dias.join(","), hora, JSON.stringify(trazo), body.activa !== false],
    );
    await c.query("DELETE FROM ruta_colonias WHERE ruta_id = ?", [id]);
    for (const [orden, coloniaId] of coloniaIds.entries()) {
      await c.query("INSERT INTO ruta_colonias (ruta_id, colonia_id, orden) VALUES (?, ?, ?)", [id, coloniaId, orden]);
    }
  });
  res.json({ id });
}

admin.post("/rutas", (req, res) => guardarRuta(randomUUID(), req.body ?? {}, res));
admin.put("/rutas/:id", (req, res) => guardarRuta(req.params.id, req.body ?? {}, res));

/** Activa o pausa una ruta sin tocar su trazo ni sus colonias. */
admin.put("/rutas/:id/estado", async (req, res) => {
  if (typeof req.body?.activa !== "boolean") return malo(res, "Indica si la ruta queda activa o no.");
  const r = await ejecutar("UPDATE rutas SET activa = ? WHERE id = ?", [req.body.activa, req.params.id]);
  if (!r.affectedRows) return res.status(404).json({ error: "No encontramos esa ruta." });
  res.json({ ok: true });
});

/** Elimina una ruta. El historial de recorridos se conserva (guarda el nombre de la ruta). */
admin.delete("/rutas/:id", async (req, res) => {
  const id = req.params.id;
  if (!(await fila("SELECT id FROM rutas WHERE id = ?", [id]))) return res.status(404).json({ error: "No encontramos esa ruta." });
  if (await fila("SELECT id FROM recorridos WHERE ruta_id = ? AND estado = 'active'", [id])) {
    return res.status(409).json({ error: "Esta ruta tiene un recorrido en curso. Finalízalo antes de eliminarla." });
  }
  await transaccion(async (c) => {
    await c.query("UPDATE camiones SET ruta_id = NULL WHERE ruta_id = ?", [id]);
    await c.query("DELETE FROM rutas WHERE id = ?", [id]); // ruta_colonias se borra en cascada
  });
  res.json({ ok: true });
});

// ---------- Camiones ----------

admin.get("/camiones", async (_req, res) => {
  const cs = await filas<Record<string, unknown>>(
    `SELECT c.id, c.nombre, c.placas, c.ruta_id AS rutaId, r.nombre AS ruta, c.recorrido_activo AS recorridoActivo,
            c.ultima_ubicacion AS ultimaUbicacion, c.activo
     FROM camiones c LEFT JOIN rutas r ON r.id = c.ruta_id ORDER BY c.nombre`,
  );
  res.json(cs.map((c) => ({ ...c, activo: !!c.activo })));
});

const nuevoToken = () => randomBytes(24).toString("base64url");

admin.post("/camiones", async (req, res) => {
  const nombre = String(req.body?.nombre ?? "").trim();
  const placas = String(req.body?.placas ?? "").trim().toUpperCase();
  if (!nombre || nombre.length > 40) return malo(res, "Escribe el nombre del camión (máximo 40 letras).");
  if (!placas || placas.length > 40) return malo(res, "Escribe las placas del camión.");
  const id = randomUUID();
  const token = nuevoToken();
  await transaccion(async (c) => {
    await c.query("INSERT INTO camiones (id, nombre, placas) VALUES (?, ?, ?)", [id, nombre, placas]);
    await c.query("INSERT INTO dispositivos (camion_id, token_hash) VALUES (?, ?)", [id, hashToken(token)]);
  });
  // El token solo se muestra esta vez; en la base queda su hash.
  res.status(201).json({ id, token });
});

admin.post("/camiones/:id/token", async (req, res) => {
  if (!(await fila("SELECT id FROM camiones WHERE id = ?", [req.params.id]))) {
    return res.status(404).json({ error: "No encontramos ese camión." });
  }
  const token = nuevoToken();
  await ejecutar(
    "INSERT INTO dispositivos (camion_id, token_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash)",
    [req.params.id, hashToken(token)],
  );
  res.json({ token });
});

admin.put("/camiones/:id", async (req, res) => {
  const id = req.params.id;
  const camion = await fila<{ recorrido_activo: string | null; ruta_id: string | null }>(
    "SELECT recorrido_activo, ruta_id FROM camiones WHERE id = ?",
    [id],
  );
  if (!camion) return res.status(404).json({ error: "No encontramos ese camión." });
  const rutaId = req.body?.rutaId ? String(req.body.rutaId) : null;
  const activo = req.body?.activo !== false;
  if (camion.recorrido_activo && (rutaId !== camion.ruta_id || !activo)) {
    return malo(res, "Finaliza el recorrido en curso antes de cambiar la ruta o desactivar el camión.");
  }
  const nombre = String(req.body?.nombre ?? "").trim();
  const placas = String(req.body?.placas ?? "").trim().toUpperCase();
  if (!nombre || !placas) return malo(res, "El camión necesita nombre y placas.");

  await transaccion(async (c) => {
    // Un camión por ruta: se libera la ruta anterior y se quita el camión que tuviera la nueva.
    await c.query("UPDATE rutas SET camion_id = NULL WHERE camion_id = ?", [id]);
    if (rutaId) {
      await c.query("UPDATE camiones SET ruta_id = NULL WHERE ruta_id = ? AND id <> ? AND recorrido_activo IS NULL", [
        rutaId,
        id,
      ]);
      await c.query("UPDATE rutas SET camion_id = ? WHERE id = ?", [id, rutaId]);
    }
    await c.query("UPDATE camiones SET nombre = ?, placas = ?, ruta_id = ?, activo = ? WHERE id = ?", [
      nombre,
      placas,
      rutaId,
      activo,
      id,
    ]);
  });
  res.json({ ok: true });
});

// ---------- Recorridos ----------

admin.get("/recorridos", async (_req, res) => {
  res.json(
    await filas(
      `SELECT r.id, r.ruta_nombre AS ruta, r.camion_nombre AS camion, r.estado, r.inicio, r.fin, r.motivo_fin AS motivo,
              (SELECT COUNT(*) FROM ubicaciones u WHERE u.recorrido_id = r.id) AS ubicaciones
       FROM recorridos r ORDER BY r.inicio DESC LIMIT 50`,
    ),
  );
});

admin.post("/recorridos", async (req, res) => {
  const c = await fila<{
    id: string;
    nombre: string;
    ruta_id: string | null;
    recorrido_activo: string | null;
    activo: number;
    ruta: string | null;
  }>("SELECT c.*, r.nombre AS ruta FROM camiones c LEFT JOIN rutas r ON r.id = c.ruta_id WHERE c.id = ?", [
    String(req.body?.camionId ?? ""),
  ]);
  if (!c) return res.status(404).json({ error: "No encontramos ese camión." });
  if (!c.activo) return malo(res, "El camión está desactivado.");
  if (!c.ruta_id || !c.ruta) return malo(res, "Asigna una ruta al camión antes de iniciar el recorrido.");
  if (c.recorrido_activo) return malo(res, "Este camión ya tiene un recorrido en curso.");
  const id = randomUUID();
  await transaccion(async (t) => {
    await t.query(
      "INSERT INTO recorridos (id, ruta_id, camion_id, ruta_nombre, camion_nombre, estado, inicio) VALUES (?, ?, ?, ?, ?, 'active', NOW(3))",
      [id, c.ruta_id, c.id, c.ruta, c.nombre],
    );
    await t.query("UPDATE camiones SET recorrido_activo = ? WHERE id = ?", [id, c.id]);
  });
  res.status(201).json({ id });
});

export async function finalizarRecorrido(id: string, motivo: "manual" | "auto") {
  await transaccion(async (t) => {
    await t.query(
      "UPDATE recorridos SET estado = 'finished', fin = NOW(3), motivo_fin = ? WHERE id = ? AND estado = 'active'",
      [motivo, id],
    );
    await t.query("UPDATE camiones SET recorrido_activo = NULL WHERE recorrido_activo = ?", [id]);
  });
}

admin.post("/recorridos/:id/finalizar", async (req, res) => {
  await finalizarRecorrido(req.params.id, "manual");
  res.json({ ok: true });
});

// ---------- Administradores ----------

admin.get("/administradores", async (_req, res) => {
  res.json(await filas("SELECT id, correo, creado FROM cuentas WHERE rol = 'admin' ORDER BY correo"));
});

admin.post("/administradores", async (req, res) => {
  const correo = String(req.body?.correo ?? "").trim().toLowerCase();
  const esAdmin = req.body?.admin !== false;
  if (!esAdmin && correo === req.sesion!.correo) return malo(res, "No puedes quitarte tus propios permisos.");
  const r = await ejecutar("UPDATE cuentas SET rol = ? WHERE correo = ?", [esAdmin ? "admin" : "ciudadano", correo]);
  if (r.affectedRows === 0) {
    return res.status(404).json({ error: "No hay ninguna cuenta con ese correo. Primero debe registrarse." });
  }
  res.json({ ok: true });
});
