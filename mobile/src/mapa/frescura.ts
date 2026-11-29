import type { EtaColonia } from "../comun/types";

/** Principio II: más de 2 minutos sin datos y la ubicación deja de considerarse actual. */
export const MAX_ANTIGUEDAD_MS = 2 * 60_000;

export type EstadoUbicacion =
  | { tipo: "sin-datos" }
  | { tipo: "actualizada"; hora: string }
  | { tipo: "desactualizada"; hora: string; motivo: "sin-senal" | "sin-internet" };

export function formatearHoraCorta(fecha: Date): string {
  return `${fecha.getHours()}:${String(fecha.getMinutes()).padStart(2, "0")}`;
}

export function estadoUbicacion(
  ultima: Date | null,
  ahora: Date,
  conectado: boolean,
): EstadoUbicacion {
  if (!ultima) return { tipo: "sin-datos" };
  const hora = formatearHoraCorta(ultima);
  if (!conectado) return { tipo: "desactualizada", hora, motivo: "sin-internet" };
  if (ahora.getTime() - ultima.getTime() > MAX_ANTIGUEDAD_MS) {
    return { tipo: "desactualizada", hora, motivo: "sin-senal" };
  }
  return { tipo: "actualizada", hora };
}

export function textoEstado(e: EstadoUbicacion): string {
  switch (e.tipo) {
    case "sin-datos":
      return "El recorrido inició, pero aún no recibimos la ubicación del camión.";
    case "actualizada":
      return `Ubicación actualizada a las ${e.hora}.`;
    case "desactualizada":
      return e.motivo === "sin-internet"
        ? `Sin internet. Última ubicación conocida a las ${e.hora}.`
        : `Ubicación no actualizada. Última actualización a las ${e.hora}.`;
  }
}

/** ETA del camión a la colonia del usuario, en palabras. */
export function textoEta(eta: EtaColonia | undefined): string | null {
  if (!eta) return null;
  if (eta.passed) return "El camión ya pasó por tu colonia.";
  if (eta.minutes <= 1) return "El camión está llegando a tu colonia.";
  return `Llega a tu colonia en aprox. ${eta.minutes} min.`;
}
