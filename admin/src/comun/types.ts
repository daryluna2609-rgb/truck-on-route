// Copia mínima del modelo (specs/001-rutas-camion-tiempo-real/data-model.md).
import type { Timestamp } from "firebase/firestore";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Colonia {
  id: string;
  name: string;
  location: LatLng;
  active: boolean;
}

export interface Ruta {
  id: string;
  name: string;
  coloniaIds: string[];
  path: LatLng[];
  schedule: { days: number[]; startTime: string };
  truckId: string | null;
  active: boolean;
}

export interface Camion {
  id: string;
  name: string;
  plate: string;
  routeId: string | null;
  activeTripId: string | null;
  lastSeenAt: Timestamp | null;
  active: boolean;
}

export interface Recorrido {
  id: string;
  routeId: string;
  truckId: string;
  routeName: string;
  truckName: string;
  status: "active" | "finished";
  startedAt: Timestamp | null;
  endedAt: Timestamp | null;
  endedReason: "manual" | "auto" | null;
  lastLocation: (LatLng & { recordedAt: Timestamp }) | null;
}
