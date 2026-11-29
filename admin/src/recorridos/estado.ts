/** Igual que en la app: más de 2 min sin ubicación se considera sin señal. */
export const MAX_ANTIGUEDAD_MS = 2 * 60_000;

export type EstadoOperativo = "en-recorrido" | "sin-senal" | "disponible" | "sin-ruta" | "inactivo";

export const ETIQUETAS: Record<EstadoOperativo, string> = {
  "en-recorrido": "En recorrido",
  "sin-senal": "En recorrido · sin señal",
  disponible: "Disponible",
  "sin-ruta": "Sin ruta asignada",
  inactivo: "Desactivado",
};

export function estadoOperativo(
  c: { active: boolean; routeId: string | null; activeTripId: string | null },
  ultimaUbicacion: Date | null,
  ahora: Date,
): EstadoOperativo {
  if (!c.active) return "inactivo";
  if (c.activeTripId) {
    const reciente = ultimaUbicacion && ahora.getTime() - ultimaUbicacion.getTime() <= MAX_ANTIGUEDAD_MS;
    return reciente ? "en-recorrido" : "sin-senal";
  }
  return c.routeId ? "disponible" : "sin-ruta";
}
