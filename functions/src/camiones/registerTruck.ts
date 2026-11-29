import { FieldValue } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { assertAdmin } from "../auth/assertAdmin.js";
import { db } from "../firebase.js";
import { generarToken, hashToken } from "./deviceToken.js";

function texto(valor: unknown, campo: string): string {
  if (typeof valor !== "string" || valor.trim().length === 0 || valor.trim().length > 40) {
    throw new HttpsError("invalid-argument", `Escribe ${campo} (máximo 40 caracteres).`);
  }
  return valor.trim();
}

/** Reemplaza cualquier token anterior del camión por uno nuevo y lo devuelve en claro. */
export async function emitirToken(truckId: string): Promise<string> {
  const token = generarToken();
  const anteriores = await db.collection("deviceTokens").where("truckId", "==", truckId).get();
  const batch = db.batch();
  anteriores.forEach((d) => batch.delete(d.ref));
  batch.set(db.collection("deviceTokens").doc(hashToken(token)), {
    truckId,
    createdAt: FieldValue.serverTimestamp(),
  });
  await batch.commit();
  return token;
}

export const registerTruck = onCall(async (req) => {
  assertAdmin(req.auth);
  const data = (req.data ?? {}) as Record<string, unknown>;
  const name = texto(data.name, "el nombre del camión");
  const plate = texto(data.plate, "las placas").toUpperCase();

  const ref = await db.collection("trucks").add({
    name,
    plate,
    routeId: null,
    activeTripId: null,
    lastSeenAt: null,
    active: true,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { truckId: ref.id, deviceToken: await emitirToken(ref.id) };
});

export const regenerateDeviceToken = onCall(async (req) => {
  assertAdmin(req.auth);
  const truckId = (req.data ?? {}).truckId;
  if (typeof truckId !== "string" || !(await db.doc(`trucks/${truckId}`).get()).exists) {
    throw new HttpsError("not-found", "No encontramos ese camión.");
  }
  return { deviceToken: await emitirToken(truckId) };
});
