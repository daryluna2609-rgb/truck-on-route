import type { EtaColonia, LatLng } from "../types.js";
import { distanciaMetros, proyectarEnTrazo } from "./geo.js";

export const VELOCIDAD_PROMEDIO_KMH = 15;
/** Margen para no dar por "pasada" una colonia por imprecisión del GPS. */
const TOLERANCIA_PASADA_M = 50;

/**
 * ETA aproximado del camión a cada colonia: metros restantes sobre el trazo ÷ velocidad
 * promedio. Una colonia que ya quedó atrás en el trazo se marca `passed`.
 */
export function calcularEtas(
  path: LatLng[],
  colonias: { id: string; location: LatLng }[],
  camion: LatLng,
  velocidadKmh = VELOCIDAD_PROMEDIO_KMH,
): Record<string, EtaColonia> {
  const metrosPorMinuto = (velocidadKmh * 1000) / 60;
  const posCamion = proyectarEnTrazo(path, camion).recorrido;

  const etas: Record<string, EtaColonia> = {};
  for (const c of colonias) {
    const restante = proyectarEnTrazo(path, c.location).recorrido - posCamion;
    etas[c.id] = {
      minutes: Math.ceil(Math.max(0, restante) / metrosPorMinuto),
      passed: restante < -TOLERANCIA_PASADA_M,
      meters: Math.round(distanciaMetros(camion, c.location)),
    };
  }
  return etas;
}
