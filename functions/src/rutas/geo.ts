import type { LatLng } from "../types.js";

const RADIO_TIERRA_M = 6_371_000;
const RAD = Math.PI / 180;

/** Área aproximada del municipio de Huauchinango; fuera de ella se descartan ubicaciones. */
export const AREA_MUNICIPIO = { latMin: 20.05, latMax: 20.3, lngMin: -98.2, lngMax: -97.9 };

export function dentroDelMunicipio(p: LatLng): boolean {
  return (
    p.lat >= AREA_MUNICIPIO.latMin &&
    p.lat <= AREA_MUNICIPIO.latMax &&
    p.lng >= AREA_MUNICIPIO.lngMin &&
    p.lng <= AREA_MUNICIPIO.lngMax
  );
}

/** Distancia en línea recta (haversine), en metros. */
export function distanciaMetros(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h));
}

/**
 * Proyecta un punto sobre el trazo y devuelve cuántos metros del trazo hay desde el inicio
 * hasta el punto proyectado. A escala de ciudad basta una proyección plana local.
 */
export function proyectarEnTrazo(
  path: LatLng[],
  p: LatLng,
): { recorrido: number; distanciaAlTrazo: number } {
  if (path.length < 2) throw new Error("El trazo necesita al menos 2 puntos");

  const cosLat = Math.cos(path[0].lat * RAD);
  const plano = (q: LatLng) => ({
    x: q.lng * RAD * RADIO_TIERRA_M * cosLat,
    y: q.lat * RAD * RADIO_TIERRA_M,
  });
  const pt = plano(p);

  let acumulado = 0;
  let mejor = { recorrido: 0, distanciaAlTrazo: Infinity };
  for (let i = 0; i < path.length - 1; i++) {
    const a = plano(path[i]);
    const b = plano(path[i + 1]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const largo = Math.hypot(dx, dy);
    const t =
      largo === 0 ? 0 : Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / largo ** 2));
    const dist = Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
    if (dist < mejor.distanciaAlTrazo) {
      mejor = { recorrido: acumulado + t * largo, distanciaAlTrazo: dist };
    }
    acumulado += largo;
  }
  return mejor;
}
