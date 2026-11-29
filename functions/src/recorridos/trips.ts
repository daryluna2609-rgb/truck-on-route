import {
  FieldValue,
  type DocumentReference,
  type Timestamp,
  type Transaction,
} from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { assertAdmin } from "../auth/assertAdmin.js";
import { db } from "../firebase.js";
import type { Camion, Recorrido, Ruta } from "../types.js";
import { estaInactivo } from "./inactividad.js";

function finalizar(
  tx: Transaction,
  tripRef: DocumentReference,
  trip: Recorrido,
  motivo: "manual" | "auto",
) {
  tx.update(tripRef, {
    status: "finished",
    endedAt: FieldValue.serverTimestamp(),
    endedReason: motivo,
  });
  tx.update(db.doc(`trucks/${trip.truckId}`), { activeTripId: null });
}

export const startTrip = onCall(async (req) => {
  assertAdmin(req.auth);
  const truckId = (req.data ?? {}).truckId;
  if (typeof truckId !== "string") throw new HttpsError("invalid-argument", "Elige un camión.");

  const tripRef = db.collection("trips").doc();
  // La transacción garantiza un solo recorrido activo por camión (FR-021).
  await db.runTransaction(async (tx) => {
    const truckSnap = await tx.get(db.doc(`trucks/${truckId}`));
    if (!truckSnap.exists) throw new HttpsError("not-found", "No encontramos ese camión.");
    const camion = truckSnap.data() as Camion;
    if (!camion.active) throw new HttpsError("failed-precondition", "Este camión está desactivado.");
    if (camion.activeTripId) {
      throw new HttpsError("failed-precondition", "Este camión ya tiene un recorrido activo.");
    }
    if (!camion.routeId) {
      throw new HttpsError("failed-precondition", "Asigna una ruta al camión antes de iniciar.");
    }
    const ruta = (await tx.get(db.doc(`routes/${camion.routeId}`))).data() as Ruta | undefined;
    if (!ruta?.active) {
      throw new HttpsError("failed-precondition", "La ruta asignada no existe o está desactivada.");
    }

    tx.create(tripRef, {
      routeId: camion.routeId,
      truckId,
      routeName: ruta.name,
      truckName: camion.name,
      status: "active",
      startedAt: FieldValue.serverTimestamp(),
      endedAt: null,
      endedReason: null,
      lastLocation: null,
      etas: {},
    });
    tx.update(truckSnap.ref, { activeTripId: tripRef.id });
  });
  return { tripId: tripRef.id };
});

export const endTrip = onCall(async (req) => {
  assertAdmin(req.auth);
  const tripId = (req.data ?? {}).tripId;
  if (typeof tripId !== "string") throw new HttpsError("invalid-argument", "Elige un recorrido.");

  await db.runTransaction(async (tx) => {
    const tripRef = db.doc(`trips/${tripId}`);
    const snap = await tx.get(tripRef);
    if (!snap.exists) throw new HttpsError("not-found", "No encontramos ese recorrido.");
    const trip = snap.data() as Recorrido;
    if (trip.status !== "active") {
      throw new HttpsError("failed-precondition", "Este recorrido ya estaba finalizado.");
    }
    finalizar(tx, tripRef, trip, "manual");
  });
  return { ok: true };
});

export const closeStaleTrips = onSchedule("every 60 minutes", async () => {
  const activos = await db.collection("trips").where("status", "==", "active").get();
  const ahora = new Date();

  for (const doc of activos.docs) {
    const trip = doc.data() as Recorrido;
    const ultima: Timestamp = trip.lastLocation?.recordedAt ?? trip.startedAt;
    if (!estaInactivo(ultima.toDate(), ahora)) continue;

    await db.runTransaction(async (tx) => {
      const actual = (await tx.get(doc.ref)).data() as Recorrido;
      if (actual.status === "active") finalizar(tx, doc.ref, actual, "auto");
    });
    logger.info("Recorrido cerrado por inactividad", { tripId: doc.id });
  }
});
