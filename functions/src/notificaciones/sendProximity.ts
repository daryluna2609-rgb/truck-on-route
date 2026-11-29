import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import { db, messaging } from "../firebase.js";
import type { EtaColonia } from "../types.js";
import { debeAvisar, textoAviso } from "./proximity.js";

export interface Destinatario {
  uid: string;
  coloniaId: string;
  fcmTokens: string[];
}

export interface DependenciasAviso {
  buscarDestinatarios(coloniaIds: string[]): Promise<Destinatario[]>;
  /** Devuelve false si el usuario ya fue avisado en este recorrido. */
  marcarAvisado(tripId: string, uid: string, coloniaId: string): Promise<boolean>;
  enviar(tokens: string[], aviso: { title: string; body: string }, data: Record<string, string>): Promise<string[]>;
  quitarTokens(uid: string, tokens: string[]): Promise<void>;
}

export interface EntradaAviso {
  tripId: string;
  routeId: string;
  routeName: string;
  etas: Record<string, EtaColonia>;
  colonias: { id: string; name: string }[];
}

/**
 * Envía el aviso de proximidad a cada usuario de las colonias cercanas, como máximo una vez
 * por recorrido y por usuario (FR-015). Devuelve cuántos usuarios fueron avisados.
 */
export async function enviarAvisos(deps: DependenciasAviso, e: EntradaAviso): Promise<number> {
  const cercanas = e.colonias.filter((c) => e.etas[c.id] && debeAvisar(e.etas[c.id]));
  if (cercanas.length === 0) return 0;

  const destinatarios = await deps.buscarDestinatarios(cercanas.map((c) => c.id));
  let avisados = 0;
  for (const d of destinatarios) {
    // Sin tokens no se marca: si registra su teléfono durante el recorrido, aún puede recibirlo.
    if (d.fcmTokens.length === 0) continue;
    if (!(await deps.marcarAvisado(e.tripId, d.uid, d.coloniaId))) continue;

    const colonia = cercanas.find((c) => c.id === d.coloniaId)!;
    const aviso = textoAviso(e.routeName, colonia.name, e.etas[colonia.id].minutes);
    const invalidos = await deps.enviar(d.fcmTokens, aviso, {
      type: "proximity",
      tripId: e.tripId,
      routeId: e.routeId,
    });
    if (invalidos.length > 0) await deps.quitarTokens(d.uid, invalidos);
    avisados++;
  }
  return avisados;
}

const CODIGOS_TOKEN_INVALIDO = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);
const YA_EXISTE = 6; // gRPC ALREADY_EXISTS

export const dependenciasFirebase: DependenciasAviso = {
  async buscarDestinatarios(coloniaIds) {
    const snap = await db
      .collection("users")
      .where("coloniaId", "in", coloniaIds.slice(0, 30))
      .where("notificationsEnabled", "==", true)
      .get();
    return snap.docs.map((d) => ({
      uid: d.id,
      coloniaId: d.get("coloniaId") as string,
      fcmTokens: (d.get("fcmTokens") as string[] | undefined) ?? [],
    }));
  },

  async marcarAvisado(tripId, uid, coloniaId) {
    try {
      // create() falla si el documento existe: es lo que garantiza un solo aviso.
      await db
        .doc(`trips/${tripId}/notified/${uid}`)
        .create({ sentAt: FieldValue.serverTimestamp(), coloniaId });
      return true;
    } catch (err) {
      if ((err as { code?: number }).code === YA_EXISTE) return false;
      throw err;
    }
  },

  async enviar(tokens, aviso, data) {
    const res = await messaging.sendEachForMulticast({
      tokens,
      notification: aviso,
      data,
      android: { priority: "high" },
      apns: { payload: { aps: { sound: "default" } } },
    });
    const invalidos: string[] = [];
    res.responses.forEach((r, i) => {
      if (r.error && CODIGOS_TOKEN_INVALIDO.has(r.error.code)) invalidos.push(tokens[i]);
      else if (r.error) logger.warn("Fallo al enviar aviso", { code: r.error.code });
    });
    return invalidos;
  },

  async quitarTokens(uid, tokens) {
    await db.doc(`users/${uid}`).update({ fcmTokens: FieldValue.arrayRemove(...tokens) });
  },
};
