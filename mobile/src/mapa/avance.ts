import type { EtaColonia } from "../comun/types";

export interface Avance {
  /** Posición del camión en la barra, de 0 (inicio de la ruta) a 1 (fin). */
  camion: number;
  /** Posición de la colonia del usuario en la barra, o null si la ruta no pasa por ella. */
  miColonia: number | null;
  /** Primera colonia por la que el camión aún no pasa. */
  proxima: { id: string; nombre: string } | null;
}

/**
 * Dibuja el recorrido como una barra: las colonias quedan repartidas en orden de paso y el
 * camión entre la última colonia por la que ya pasó y la siguiente. Solo presenta lo que el
 * servidor calculó (`passed` de cada ETA); no estima nada en el teléfono (Principio III).
 */
export function avanceRuta(
  colonias: { id: string; nombre: string }[],
  etas: Record<string, EtaColonia> | undefined,
  miColoniaId: string | null | undefined,
): Avance {
  const n = colonias.length;
  const posicion = (i: number) => (n <= 1 ? 1 : i / (n - 1));
  const indiceMia = miColoniaId ? colonias.findIndex((c) => c.id === miColoniaId) : -1;
  const miColonia = indiceMia >= 0 ? posicion(indiceMia) : null;

  if (!etas || n === 0) return { camion: 0, miColonia, proxima: colonias[0] ?? null };

  const pasadas = colonias.filter((c) => etas[c.id]?.passed).length;
  const proxima = colonias.find((c) => !etas[c.id]?.passed) ?? null;
  let camion: number;
  if (pasadas === 0) camion = 0;
  else if (pasadas >= n) camion = 1;
  else camion = (posicion(pasadas - 1) + posicion(pasadas)) / 2;
  return { camion, miColonia, proxima };
}
