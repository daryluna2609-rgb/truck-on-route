export const HORAS_INACTIVIDAD = 12;

/** Un recorrido activo se cierra solo si no recibe ubicaciones en 12 h. */
export function estaInactivo(ultimaActividad: Date, ahora: Date, horas = HORAS_INACTIVIDAD): boolean {
  return ahora.getTime() - ultimaActividad.getTime() > horas * 3_600_000;
}
