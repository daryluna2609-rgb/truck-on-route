import { randomUUID } from "node:crypto";
import { Router } from "express";
import { abrirSesion, cerrarSesion, hashContrasena, requiereSesion, verificarContrasena } from "./auth.js";
import { coloniaPublica, enVivo, rutaCompleta, type ColoniaDb, type RutaDb } from "./datos.js";
import { ejecutar, fila, filas, transaccion } from "./db.js";
import { validarPerfil } from "./logica/perfil.js";

export const ciudadano = Router();

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

ciudadano.post("/registro", async (req, res) => {
  const correo = String(req.body?.correo ?? "").trim().toLowerCase();
  const contrasena = String(req.body?.contrasena ?? "");
  if (!CORREO.test(correo)) return res.status(400).json({ error: "Escribe un correo válido, por ejemplo nombre@correo.com." });
  if (contrasena.length < 8) return res.status(400).json({ error: "La contraseña debe tener al menos 8 caracteres." });
  // Nombre y teléfono son opcionales al registrarse.
  const perfil = validarPerfil(req.body);
  if (!perfil.ok) return res.status(400).json({ error: perfil.error });
  if (await fila("SELECT id FROM cuentas WHERE correo = ?", [correo])) {
    return res.status(409).json({ error: "Ese correo ya tiene una cuenta. Inicia sesión." });
  }
  const id = randomUUID();
  const hash = await hashContrasena(contrasena);
  await transaccion(async (c) => {
    await c.query("INSERT INTO cuentas (id, correo, hash, nombre, telefono) VALUES (?, ?, ?, ?, ?)", [
      id,
      correo,
      hash,
      perfil.value.nombre,
      perfil.value.telefono,
    ]);
    await c.query("INSERT INTO usuarios (id, creado) VALUES (?, NOW(3))", [id]);
  });
  const token = abrirSesion(res, id);
  res.status(201).json({ id, correo, rol: "ciudadano", token });
});

ciudadano.post("/entrar", async (req, res) => {
  const correo = String(req.body?.correo ?? "").trim().toLowerCase();
  const cuenta = await fila<{ id: string; correo: string; hash: string; rol: string }>(
    "SELECT * FROM cuentas WHERE correo = ?",
    [correo],
  );
  if (!cuenta || !(await verificarContrasena(String(req.body?.contrasena ?? ""), cuenta.hash))) {
    return res.status(401).json({ error: "Correo o contraseña incorrectos." });
  }
  const token = abrirSesion(res, cuenta.id);
  res.json({ id: cuenta.id, correo: cuenta.correo, rol: cuenta.rol, token });
});

ciudadano.post("/salir", async (req, res) => {
  // Al cerrar sesión, este teléfono deja de recibir los avisos de esa cuenta.
  if (req.body?.pushToken) await ejecutar("DELETE FROM push_tokens WHERE token = ?", [String(req.body.pushToken)]);
  cerrarSesion(res);
  res.json({ ok: true });
});

ciudadano.get("/yo", async (req, res) => {
  if (!req.sesion) return res.json({ sesion: null });
  const pref = await fila<{ colonia_id: string | null; notificaciones_activas: number }>(
    "SELECT colonia_id, notificaciones_activas FROM usuarios WHERE id = ?",
    [req.sesion.id],
  );
  res.json({
    sesion: req.sesion,
    preferencias: { coloniaId: pref?.colonia_id ?? null, notificaciones: !!(pref?.notificaciones_activas ?? 1) },
  });
});

// Todo lo siguiente requiere sesión.
ciudadano.use(requiereSesion);

ciudadano.get("/colonias", async (_req, res) => {
  const cs = await filas<ColoniaDb>("SELECT * FROM colonias WHERE activa ORDER BY nombre");
  res.json(cs.map(coloniaPublica));
});

ciudadano.get("/rutas", async (_req, res) => {
  const rs = await filas<RutaDb>("SELECT * FROM rutas WHERE activa ORDER BY nombre");
  res.json(await Promise.all(rs.map(rutaCompleta)));
});

ciudadano.get("/rutas/:id", async (req, res) => {
  const r = await fila<RutaDb>("SELECT * FROM rutas WHERE id = ? AND activa", [req.params.id]);
  if (!r) return res.status(404).json({ error: "No encontramos esa ruta." });
  res.json(await rutaCompleta(r));
});

ciudadano.get("/rutas/:id/en-vivo", async (req, res) => {
  res.json(await enVivo(req.params.id));
});

/**
 * Pantalla de inicio: el estado de las rutas que pasan por una colonia. Por defecto la del
 * usuario; con ?colonia=<id> la que buscó en la app (datos públicos de rutas, no del usuario).
 */
ciudadano.get("/inicio", async (req, res) => {
  let coloniaId = req.query.colonia ? String(req.query.colonia) : null;
  if (!coloniaId) {
    const pref = await fila<{ colonia_id: string | null }>("SELECT colonia_id FROM usuarios WHERE id = ?", [req.sesion!.id]);
    coloniaId = pref?.colonia_id ?? null;
  }
  if (!coloniaId) return res.json({ colonia: null, rutas: [] });
  const colonia = await fila<ColoniaDb>("SELECT * FROM colonias WHERE id = ? AND activa", [coloniaId]);
  if (!colonia) return res.json({ colonia: null, rutas: [] });
  const rutas = await filas<{ id: string; nombre: string; dias: string; hora_inicio: string }>(
    `SELECT r.id, r.nombre, r.dias, r.hora_inicio FROM rutas r JOIN ruta_colonias rc ON rc.ruta_id = r.id
     WHERE rc.colonia_id = ? AND r.activa ORDER BY r.nombre`,
    [coloniaId],
  );
  res.json({
    colonia: coloniaPublica(colonia),
    rutas: await Promise.all(
      rutas.map(async (r) => ({
        id: r.id,
        nombre: r.nombre,
        dias: r.dias.split(",").filter(Boolean).map(Number),
        horaInicio: r.hora_inicio.slice(0, 5),
        // Orden de paso, para dibujar el avance del camión y la próxima parada en la app.
        colonias: await filas<{ id: string; nombre: string }>(
          `SELECT c.id, c.nombre FROM ruta_colonias rc JOIN colonias c ON c.id = rc.colonia_id
           WHERE rc.ruta_id = ? ORDER BY rc.orden`,
          [r.id],
        ),
        enVivo: await enVivo(r.id),
      })),
    ),
  });
});

/** Token de Expo Push del teléfono, para avisar aunque la app esté cerrada. */
ciudadano.post("/push-token", async (req, res) => {
  const token = String(req.body?.token ?? "");
  if (!/^Expo(nent)?PushToken\[.+\]$/.test(token)) return res.status(400).json({ error: "invalid_token" });
  await ejecutar(
    "INSERT INTO push_tokens (token, usuario_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE usuario_id = VALUES(usuario_id)",
    [token, req.sesion!.id],
  );
  res.json({ ok: true });
});

ciudadano.put("/preferencias", async (req, res) => {
  const coloniaId = req.body?.coloniaId ? String(req.body.coloniaId) : null;
  if (coloniaId && !(await fila("SELECT id FROM colonias WHERE id = ? AND activa", [coloniaId]))) {
    return res.status(400).json({ error: "Elige una colonia de la lista." });
  }
  await ejecutar("UPDATE usuarios SET colonia_id = ?, notificaciones_activas = ? WHERE id = ?", [
    coloniaId,
    req.body?.notificaciones !== false,
    req.sesion!.id,
  ]);
  res.json({ ok: true });
});

/** Perfil del usuario de la sesión. Solo se lee y escribe la cuenta propia (Principio V). */
ciudadano.get("/perfil", async (req, res) => {
  const p = await fila<{ correo: string; nombre: string | null; telefono: string | null }>(
    "SELECT correo, nombre, telefono FROM cuentas WHERE id = ?",
    [req.sesion!.id],
  );
  res.json({ correo: p?.correo ?? req.sesion!.correo, nombre: p?.nombre ?? null, telefono: p?.telefono ?? null });
});

ciudadano.put("/perfil", async (req, res) => {
  const r = validarPerfil(req.body);
  if (!r.ok) return res.status(400).json({ error: r.error });
  await ejecutar("UPDATE cuentas SET nombre = ?, telefono = ? WHERE id = ?", [r.value.nombre, r.value.telefono, req.sesion!.id]);
  res.json({ correo: req.sesion!.correo, ...r.value });
});

/** Avisos de proximidad del usuario; la página los consulta cada pocos segundos. */
ciudadano.get("/avisos", async (req, res) => {
  const desde = new Date(String(req.query.desde ?? 0));
  const avisos = await filas<{ recorrido_id: string; enviado: Date; ruta: string; colonia: string; ruta_id: string }>(
    `SELECT a.recorrido_id, a.enviado, r.ruta_nombre AS ruta, r.ruta_id, c.nombre AS colonia
     FROM avisos_enviados a JOIN recorridos r ON r.id = a.recorrido_id JOIN colonias c ON c.id = a.colonia_id
     WHERE a.usuario_id = ? AND a.enviado > ? ORDER BY a.enviado`,
    [req.sesion!.id, Number.isNaN(desde.getTime()) ? new Date(0) : desde],
  );
  res.json(
    avisos.map((a) => ({
      title: "El camión está cerca",
      body: `El camión de la ruta ${a.ruta} está por llegar a ${a.colonia}.`,
      enviado: a.enviado,
      rutaId: a.ruta_id,
      recorridoId: a.recorrido_id,
    })),
  );
});
