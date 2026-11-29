import type { LatLng } from "./logica/tipos.js";
import { calcularEtas } from "./logica/eta.js";
import { filas, fila } from "./db.js";

export interface RutaDb {
  id: string;
  nombre: string;
  dias: string;
  hora_inicio: string;
  trazo: LatLng[];
  camion_id: string | null;
  activa: number;
}

export interface ColoniaDb {
  id: string;
  nombre: string;
  lat: number;
  lng: number;
  activa: number;
}

export const coloniaPublica = (c: ColoniaDb) => ({
  id: c.id,
  nombre: c.nombre,
  lat: Number(c.lat),
  lng: Number(c.lng),
  activa: !!c.activa,
});

export async function coloniasDeRuta(rutaId: string) {
  const cs = await filas<ColoniaDb & { orden: number }>(
    `SELECT c.*, rc.orden FROM ruta_colonias rc JOIN colonias c ON c.id = rc.colonia_id
     WHERE rc.ruta_id = ? ORDER BY rc.orden`,
    [rutaId],
  );
  return cs.map(coloniaPublica);
}

export async function rutaCompleta(r: RutaDb) {
  const camion = r.camion_id
    ? await fila<{ id: string; nombre: string; placas: string }>("SELECT id, nombre, placas FROM camiones WHERE id = ?", [r.camion_id])
    : undefined;
  return {
    id: r.id,
    nombre: r.nombre,
    dias: r.dias.split(",").filter(Boolean).map(Number),
    horaInicio: r.hora_inicio.slice(0, 5),
    trazo: r.trazo,
    activa: !!r.activa,
    camion: camion ?? null,
    colonias: await coloniasDeRuta(r.id),
  };
}

/** Recorrido activo de una ruta con su última ubicación y el ETA a cada colonia. */
export async function enVivo(rutaId: string) {
  const rec = await fila<{ id: string; camion_id: string; camion_nombre: string; inicio: Date }>(
    "SELECT id, camion_id, camion_nombre, inicio FROM recorridos WHERE ruta_id = ? AND estado = 'active' ORDER BY inicio DESC LIMIT 1",
    [rutaId],
  );
  if (!rec) return { activo: false as const };

  const ultima = await fila<{ lat: string; lng: string; registrada: Date }>(
    "SELECT lat, lng, registrada FROM ubicaciones WHERE recorrido_id = ? ORDER BY registrada DESC LIMIT 1",
    [rec.id],
  );
  const ubicacion = ultima ? { lat: Number(ultima.lat), lng: Number(ultima.lng), registrada: ultima.registrada } : null;

  let etas = {};
  const ruta = await fila<RutaDb>("SELECT * FROM rutas WHERE id = ?", [rutaId]);
  if (ubicacion && ruta && ruta.trazo.length >= 2) {
    const colonias = await coloniasDeRuta(rutaId);
    etas = calcularEtas(ruta.trazo, colonias.map((c) => ({ id: c.id, location: { lat: c.lat, lng: c.lng } })), ubicacion);
  }
  return {
    activo: true as const,
    recorridoId: rec.id,
    camion: { id: rec.camion_id, nombre: rec.camion_nombre },
    inicio: rec.inicio,
    ubicacion,
    etas,
  };
}
