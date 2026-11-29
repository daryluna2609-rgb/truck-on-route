import type { EtaColonia } from "../types.js";

export const UMBRAL_MINUTOS = 5;
export const UMBRAL_METROS = 500;

/** Avisar si el camión aún no pasa y está a ≤ 5 min o ≤ 500 m, lo que ocurra primero. */
export function debeAvisar(eta: EtaColonia): boolean {
  return !eta.passed && (eta.minutes <= UMBRAL_MINUTOS || eta.meters <= UMBRAL_METROS);
}

export function textoAviso(
  rutaNombre: string,
  coloniaNombre: string,
  minutos: number,
): { title: string; body: string } {
  const cuando = minutos <= 1 ? "en aprox. 1 min" : `en aprox. ${minutos} min`;
  return {
    title: "El camión está cerca",
    body: `El camión de la ruta ${rutaNombre} llegará a ${coloniaNombre} ${cuando}.`,
  };
}
