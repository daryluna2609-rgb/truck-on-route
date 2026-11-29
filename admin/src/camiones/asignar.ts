import { doc, writeBatch } from "firebase/firestore";
import { db } from "../comun/firebase";
import type { Camion, Ruta } from "../comun/types";

/**
 * Asigna un camión a una ruta (o la quita con routeId = null) manteniendo consistentes
 * `trucks.routeId` y `routes.truckId`: una ruta tiene un camión y un camión una ruta.
 */
export async function asignarRuta(camion: Camion, routeId: string | null, rutas: Ruta[]) {
  const batch = writeBatch(db);
  if (camion.routeId && camion.routeId !== routeId) {
    batch.update(doc(db, "routes", camion.routeId), { truckId: null });
  }
  if (routeId) {
    const anterior = rutas.find((r) => r.id === routeId)?.truckId;
    if (anterior && anterior !== camion.id) batch.update(doc(db, "trucks", anterior), { routeId: null });
    batch.update(doc(db, "routes", routeId), { truckId: camion.id });
  }
  batch.update(doc(db, "trucks", camion.id), { routeId });
  await batch.commit();
}
