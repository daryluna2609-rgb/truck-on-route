import { dentroDelMunicipio } from "../rutas/geo.js";

export interface UbicacionValida {
  lat: number;
  lng: number;
  recordedAt: Date;
}

export type ResultadoPayload =
  | { ok: true; value: UbicacionValida }
  | { ok: false; status: 400 | 422; error: "invalid_payload" | "out_of_range" };

const MAX_FUTURO_MS = 60_000;

export function validarPayload(body: unknown, ahora: Date): ResultadoPayload {
  if (typeof body !== "object" || body === null) return invalido();
  const { lat, lng, recordedAt } = body as Record<string, unknown>;
  if (typeof lat !== "number" || typeof lng !== "number") return invalido();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return invalido();

  let fecha = ahora;
  if (recordedAt !== undefined) {
    if (typeof recordedAt !== "string") return invalido();
    fecha = new Date(recordedAt);
    if (Number.isNaN(fecha.getTime())) return invalido();
  }

  if (!dentroDelMunicipio({ lat, lng }) || fecha.getTime() - ahora.getTime() > MAX_FUTURO_MS) {
    return { ok: false, status: 422, error: "out_of_range" };
  }
  return { ok: true, value: { lat, lng, recordedAt: fecha } };
}

function invalido(): ResultadoPayload {
  return { ok: false, status: 400, error: "invalid_payload" };
}
