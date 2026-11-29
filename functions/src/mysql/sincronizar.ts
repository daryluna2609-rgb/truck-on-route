import { onDocumentCreated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { ejecutar, MYSQL_PASSWORD } from "./conexion.js";
import {
  sentenciaAviso,
  sentenciasCamion,
  sentenciasColonia,
  sentenciasRecorrido,
  sentenciasRuta,
  sentenciasUsuario,
  sentenciaUbicacion,
  type Sentencia,
} from "./mapeo.js";

// Firestore → MySQL. Cada cambio en Firestore se replica en MySQL; si MySQL falla, el trigger
// se reintenta (retry: true) y como las sentencias son idempotentes no se duplican datos.
const opciones = { secrets: [MYSQL_PASSWORD], retry: true };

function replicar(ruta: string, mapear: (id: string, datos: Record<string, unknown> | null) => Sentencia[]) {
  return onDocumentWritten({ ...opciones, document: ruta }, async (event) => {
    const despues = event.data?.after;
    await ejecutar(mapear(event.params.id, despues?.exists ? despues.data()! : null));
  });
}

export const mysqlColonias = replicar("colonias/{id}", sentenciasColonia);
export const mysqlRutas = replicar("routes/{id}", sentenciasRuta);
export const mysqlCamiones = replicar("trucks/{id}", sentenciasCamion);
export const mysqlRecorridos = replicar("trips/{id}", sentenciasRecorrido);
export const mysqlUsuarios = replicar("users/{id}", sentenciasUsuario);

export const mysqlUbicaciones = onDocumentCreated(
  { ...opciones, document: "trips/{tripId}/locations/{locId}" },
  async (event) => {
    if (!event.data) return;
    await ejecutar([sentenciaUbicacion(event.params.tripId, event.params.locId, event.data.data())]);
  },
);

export const mysqlAvisos = onDocumentCreated(
  { ...opciones, document: "trips/{tripId}/notified/{uid}" },
  async (event) => {
    if (!event.data) return;
    await ejecutar([sentenciaAviso(event.params.tripId, event.params.uid, event.data.data())]);
  },
);
