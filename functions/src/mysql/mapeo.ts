// Traduce documentos de Firestore a sentencias SQL para MySQL (database/mysql/schema.sql).
// Funciones puras: sin conexión, fáciles de probar.

export interface Sentencia {
  sql: string;
  params: unknown[];
}

type Datos = Record<string, unknown>;

/** Timestamp de Firestore (o Date) → Date; cualquier otra cosa → null. */
export function fecha(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (v && typeof (v as { toDate?: unknown }).toDate === "function") {
    return (v as { toDate: () => Date }).toDate();
  }
  return null;
}

function borrar(tabla: string, id: string): Sentencia[] {
  return [{ sql: `DELETE FROM ${tabla} WHERE id = ?`, params: [id] }];
}

/** INSERT … ON DUPLICATE KEY UPDATE con todas las columnas salvo la llave. */
function upsert(tabla: string, fila: Datos): Sentencia {
  const columnas = Object.keys(fila);
  const actualizar = columnas.filter((c) => c !== "id").map((c) => `${c} = VALUES(${c})`);
  return {
    sql:
      `INSERT INTO ${tabla} (${columnas.join(", ")}) VALUES (${columnas.map(() => "?").join(", ")}) ` +
      `ON DUPLICATE KEY UPDATE ${actualizar.join(", ")}`,
    params: Object.values(fila),
  };
}

export function sentenciasColonia(id: string, d: Datos | null): Sentencia[] {
  if (!d) return borrar("colonias", id);
  const loc = d.location as { lat: number; lng: number };
  return [upsert("colonias", { id, nombre: d.name, lat: loc.lat, lng: loc.lng, activa: d.active !== false })];
}

export function sentenciasRuta(id: string, d: Datos | null): Sentencia[] {
  if (!d) return borrar("rutas", id);
  const horario = d.schedule as { days: number[]; startTime: string };
  const coloniaIds = (d.coloniaIds as string[] | undefined) ?? [];
  return [
    upsert("rutas", {
      id,
      nombre: d.name,
      dias: [...horario.days].sort((a, b) => a - b).join(","),
      hora_inicio: `${horario.startTime}:00`,
      trazo: JSON.stringify(d.path ?? []),
      camion_id: d.truckId ?? null,
      activa: d.active !== false,
    }),
    { sql: "DELETE FROM ruta_colonias WHERE ruta_id = ?", params: [id] },
    ...coloniaIds.map((coloniaId, orden) => ({
      sql: "INSERT INTO ruta_colonias (ruta_id, colonia_id, orden) VALUES (?, ?, ?)",
      params: [id, coloniaId, orden],
    })),
  ];
}

export function sentenciasCamion(id: string, d: Datos | null): Sentencia[] {
  if (!d) return borrar("camiones", id);
  return [
    upsert("camiones", {
      id,
      nombre: d.name,
      placas: d.plate,
      ruta_id: d.routeId ?? null,
      recorrido_activo: d.activeTripId ?? null,
      ultima_ubicacion: fecha(d.lastSeenAt),
      activo: d.active !== false,
    }),
  ];
}

export function sentenciasRecorrido(id: string, d: Datos | null): Sentencia[] {
  if (!d) return borrar("recorridos", id);
  return [
    upsert("recorridos", {
      id,
      ruta_id: d.routeId,
      camion_id: d.truckId,
      ruta_nombre: d.routeName,
      camion_nombre: d.truckName,
      estado: d.status,
      inicio: fecha(d.startedAt),
      fin: fecha(d.endedAt),
      motivo_fin: d.endedReason ?? null,
    }),
  ];
}

export function sentenciasUsuario(id: string, d: Datos | null): Sentencia[] {
  if (!d) return borrar("usuarios", id);
  return [
    upsert("usuarios", {
      id,
      colonia_id: d.coloniaId ?? null,
      notificaciones_activas: d.notificationsEnabled !== false,
      creado: fecha(d.createdAt),
    }),
  ];
}

export function sentenciaUbicacion(tripId: string, id: string, d: Datos): Sentencia {
  return {
    // INSERT IGNORE: si el trigger se reintenta, no duplica ni falla.
    sql: "INSERT IGNORE INTO ubicaciones (id, recorrido_id, lat, lng, registrada) VALUES (?, ?, ?, ?, ?)",
    params: [id, tripId, d.lat, d.lng, fecha(d.recordedAt)],
  };
}

export function sentenciaAviso(tripId: string, uid: string, d: Datos): Sentencia {
  return {
    sql:
      "INSERT IGNORE INTO avisos_enviados (recorrido_id, usuario_id, colonia_id, enviado) VALUES (?, ?, ?, ?)",
    params: [tripId, uid, d.coloniaId, fecha(d.sentAt) ?? new Date()],
  };
}
