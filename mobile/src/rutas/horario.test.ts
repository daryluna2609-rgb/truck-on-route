import { describe, expect, it } from "vitest";
import { formatearHora, formatearHorario, proximoPaso } from "./horario";

describe("formatearHora", () => {
  it.each([
    ["07:00", "7:00 a. m."],
    ["12:30", "12:30 p. m."],
    ["00:05", "12:05 a. m."],
    ["18:45", "6:45 p. m."],
  ])("%s → %s", (entrada, salida) => {
    expect(formatearHora(entrada)).toBe(salida);
  });
});

describe("formatearHorario", () => {
  it("lista los días en orden", () => {
    expect(formatearHorario({ days: [5, 1, 3], startTime: "07:00" })).toBe("Lun, Mié y Vie · 7:00 a. m.");
  });

  it("resume todos los días", () => {
    expect(formatearHorario({ days: [1, 2, 3, 4, 5, 6, 7], startTime: "08:00" })).toBe(
      "Todos los días · 8:00 a. m.",
    );
  });
});

describe("proximoPaso", () => {
  // Miércoles 21 de octubre de 2026, 6:00 a. m. (hora local).
  const MIERCOLES_6AM = new Date(2026, 9, 21, 6, 0);
  const horario = { days: [1, 3, 5], startTime: "07:00" };

  it("dice hoy si aún no llega la hora", () => {
    expect(proximoPaso(horario, MIERCOLES_6AM)).toBe("Hoy 7:00 a. m.");
  });

  it("salta al siguiente día de servicio si ya pasó la hora", () => {
    expect(proximoPaso(horario, new Date(2026, 9, 21, 8, 0))).toBe("El viernes 7:00 a. m.");
  });

  it("dice mañana cuando corresponde", () => {
    expect(proximoPaso({ days: [4], startTime: "07:00" }, MIERCOLES_6AM)).toBe("Mañana 7:00 a. m.");
  });

  it("devuelve null sin días de servicio", () => {
    expect(proximoPaso({ days: [], startTime: "07:00" }, MIERCOLES_6AM)).toBeNull();
  });
});
