import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import { onRequest } from "firebase-functions/v2/https";
import { extraerBearer, hashToken } from "../camiones/deviceToken.js";
import { db } from "../firebase.js";
import { dependenciasFirebase, enviarAvisos } from "../notificaciones/sendProximity.js";
import { calcularEtas } from "../rutas/eta.js";
import type { Colonia, Recorrido, Ruta } from "../types.js";
import { validarPayload } from "./payload.js";

/** Recibe la ubicación del dispositivo GPS. Contrato: contracts/ingest-location.md */
export const ingestLocation = onRequest(async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const token = extraerBearer(req.get("authorization"));
  const tokenDoc = token ? await db.doc(`deviceTokens/${hashToken(token)}`).get() : null;
  if (!tokenDoc?.exists) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  const truckId = tokenDoc.get("truckId") as string;

  const payload = validarPayload(req.body, new Date());
  if (!payload.ok) {
    res.status(payload.status).json({ error: payload.error });
    return;
  }
  const { lat, lng, recordedAt } = payload.value;

  const tripId = (await db.doc(`trucks/${truckId}`).get()).get("activeTripId") as string | null;
  const tripSnap = tripId ? await db.doc(`trips/${tripId}`).get() : null;
  const trip = tripSnap?.data() as Recorrido | undefined;
  if (!tripSnap || trip?.status !== "active") {
    res.status(409).json({ error: "no_active_trip" });
    return;
  }

  const ruta = (await db.doc(`routes/${trip.routeId}`).get()).data() as Ruta;
  const coloniaDocs = ruta.coloniaIds.length
    ? await db.getAll(...ruta.coloniaIds.map((id) => db.doc(`colonias/${id}`)))
    : [];
  const colonias = coloniaDocs
    .filter((d) => d.exists)
    .map((d) => ({ id: d.id, ...(d.data() as Colonia) }));

  const recordedTs = Timestamp.fromDate(recordedAt);
  const batch = db.batch();
  batch.create(tripSnap.ref.collection("locations").doc(), {
    lat,
    lng,
    recordedAt: recordedTs,
    receivedAt: FieldValue.serverTimestamp(),
  });

  // Una ubicación que llega tarde se guarda en el historial, pero no reemplaza a una más nueva.
  const esMasReciente =
    !trip.lastLocation || trip.lastLocation.recordedAt.toMillis() <= recordedTs.toMillis();
  const etas = calcularEtas(ruta.path, colonias, { lat, lng });
  if (esMasReciente) {
    batch.update(tripSnap.ref, { lastLocation: { lat, lng, recordedAt: recordedTs }, etas });
    batch.update(db.doc(`trucks/${truckId}`), { lastSeenAt: recordedTs });
  }
  await batch.commit();

  if (esMasReciente) {
    try {
      await enviarAvisos(dependenciasFirebase, {
        tripId: tripSnap.id,
        routeId: trip.routeId,
        routeName: trip.routeName,
        etas,
        colonias,
      });
    } catch (err) {
      // La ubicación ya quedó guardada; un fallo de avisos no debe hacer reintentar al dispositivo.
      logger.error("Error al enviar avisos de proximidad", { tripId: tripSnap.id, err });
    }
  }
  res.status(204).end();
});
