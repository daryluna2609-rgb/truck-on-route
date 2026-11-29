import type { Horario } from "../comun/types";

const DIAS = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DIAS_LARGOS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export function formatearHora(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const sufijo = h < 12 ? "a. m." : "p. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${sufijo}`;
}

/** "Lun, Mié y Vie · 7:00 a. m." */
export function formatearHorario(h: Horario): string {
  const dias = [...h.days].sort((a, b) => a - b).map((d) => DIAS[d]);
  const lista =
    dias.length === 7
      ? "Todos los días"
      : dias.length <= 1
        ? (dias[0] ?? "Sin días")
        : `${dias.slice(0, -1).join(", ")} y ${dias[dias.length - 1]}`;
  return `${lista} · ${formatearHora(h.startTime)}`;
}

/** Día ISO (1 = lunes … 7 = domingo). */
function diaIso(fecha: Date): number {
  return fecha.getDay() === 0 ? 7 : fecha.getDay();
}

/** "Hoy 7:00 a. m.", "Mañana 7:00 a. m." o "El viernes 7:00 a. m."; null si no hay días. */
export function proximoPaso(h: Horario, ahora: Date): string | null {
  if (h.days.length === 0) return null;
  const [hh, mm] = h.startTime.split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const fecha = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i, hh, mm);
    if (!h.days.includes(diaIso(fecha)) || fecha < ahora) continue;
    const dia = i === 0 ? "Hoy" : i === 1 ? "Mañana" : `El ${DIAS_LARGOS[diaIso(fecha)]}`;
    return `${dia} ${formatearHora(h.startTime)}`;
  }
  return null;
}
