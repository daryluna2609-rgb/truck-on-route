import { setGlobalOptions } from "firebase-functions/v2";

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

export { setAdminRole } from "./auth/setAdminRole.js";
export { registerTruck, regenerateDeviceToken } from "./camiones/registerTruck.js";
export { startTrip, endTrip, closeStaleTrips } from "./recorridos/trips.js";
export { ingestLocation } from "./ubicacion/ingestLocation.js";
export {
  mysqlAvisos,
  mysqlCamiones,
  mysqlColonias,
  mysqlRecorridos,
  mysqlRutas,
  mysqlUbicaciones,
  mysqlUsuarios,
} from "./mysql/sincronizar.js";
