import type { Colonia } from "../comun/types";

/** Quita acentos y mayúsculas para que "paraiso" encuentre "El Paraíso". */
export const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function filtrarColonias(colonias: Colonia[], busqueda: string, max = 6): Colonia[] {
  const q = normalizar(busqueda);
  if (!q) return [];
  return colonias.filter((c) => normalizar(c.nombre).includes(q)).slice(0, max);
}
