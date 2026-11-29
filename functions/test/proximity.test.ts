import { describe, expect, it, vi } from "vitest";

vi.mock("../src/firebase.js", () => ({ db: {}, messaging: {} }));

import { debeAvisar, textoAviso } from "../src/notificaciones/proximity.js";
import { enviarAvisos, type DependenciasAviso } from "../src/notificaciones/sendProximity.js";

describe("debeAvisar", () => {
  it("avisa con ETA ≤ 5 min aunque esté lejos", () => {
    expect(debeAvisar({ minutes: 5, passed: false, meters: 1200 })).toBe(true);
  });

  it("avisa a ≤ 500 m aunque el ETA sea mayor", () => {
    expect(debeAvisar({ minutes: 9, passed: false, meters: 500 })).toBe(true);
  });

  it("no avisa si está lejos y tarda más de 5 min", () => {
    expect(debeAvisar({ minutes: 6, passed: false, meters: 501 })).toBe(false);
  });

  it("no avisa si el camión ya pasó por la colonia", () => {
    expect(debeAvisar({ minutes: 0, passed: true, meters: 80 })).toBe(false);
  });
});

describe("textoAviso", () => {
  it("redacta el aviso en español con ruta, colonia y minutos", () => {
    expect(textoAviso("Centro", "Col. Centro", 4).body).toBe(
      "El camión de la ruta Centro llegará a Col. Centro en aprox. 4 min.",
    );
  });
});

function depsFalsas(destinatarios: { uid: string; coloniaId: string; fcmTokens: string[] }[]) {
  const avisados = new Set<string>();
  const enviados: string[] = [];
  const deps: DependenciasAviso = {
    buscarDestinatarios: vi.fn(async (ids: string[]) =>
      destinatarios.filter((d) => ids.includes(d.coloniaId)),
    ),
    marcarAvisado: vi.fn(async (tripId: string, uid: string) => {
      const clave = `${tripId}/${uid}`;
      if (avisados.has(clave)) return false;
      avisados.add(clave);
      return true;
    }),
    enviar: vi.fn(async (tokens: string[]) => {
      enviados.push(...tokens);
      return tokens.filter((t) => t.startsWith("malo"));
    }),
    quitarTokens: vi.fn(async () => {}),
  };
  return { deps, enviados };
}

const entrada = (minutes: number, tripId = "trip1") => ({
  tripId,
  routeId: "r1",
  routeName: "Centro",
  etas: { c1: { minutes, passed: false, meters: 2000 } },
  colonias: [{ id: "c1", name: "Col. Centro" }],
});

describe("enviarAvisos", () => {
  it("avisa una sola vez por recorrido y usuario aunque el camión siga cerca", async () => {
    const { deps, enviados } = depsFalsas([{ uid: "u1", coloniaId: "c1", fcmTokens: ["t1"] }]);
    expect(await enviarAvisos(deps, entrada(4))).toBe(1);
    expect(await enviarAvisos(deps, entrada(2))).toBe(0);
    expect(await enviarAvisos(deps, entrada(1))).toBe(0);
    expect(enviados).toEqual(["t1"]);
  });

  it("vuelve a avisar en un recorrido distinto", async () => {
    const { deps } = depsFalsas([{ uid: "u1", coloniaId: "c1", fcmTokens: ["t1"] }]);
    await enviarAvisos(deps, entrada(4, "trip1"));
    expect(await enviarAvisos(deps, entrada(4, "trip2"))).toBe(1);
  });

  it("no consulta usuarios si ninguna colonia está cerca", async () => {
    const { deps } = depsFalsas([{ uid: "u1", coloniaId: "c1", fcmTokens: ["t1"] }]);
    expect(await enviarAvisos(deps, entrada(20))).toBe(0);
    expect(deps.buscarDestinatarios).not.toHaveBeenCalled();
  });

  it("no marca como avisado a quien no tiene tokens, para poder avisarle después", async () => {
    const { deps } = depsFalsas([{ uid: "u1", coloniaId: "c1", fcmTokens: [] }]);
    await enviarAvisos(deps, entrada(4));
    expect(deps.marcarAvisado).not.toHaveBeenCalled();
  });

  it("elimina los tokens que FCM reporta como inválidos", async () => {
    const { deps } = depsFalsas([{ uid: "u1", coloniaId: "c1", fcmTokens: ["t1", "malo1"] }]);
    await enviarAvisos(deps, entrada(4));
    expect(deps.quitarTokens).toHaveBeenCalledWith("u1", ["malo1"]);
  });
});
