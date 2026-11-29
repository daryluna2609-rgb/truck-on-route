import type { Timestamp } from "firebase-admin/firestore";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Colonia {
  name: string;
  location: LatLng;
  active: boolean;
}

export interface Ruta {
  name: string;
  coloniaIds: string[];
  path: LatLng[];
  schedule: { days: number[]; startTime: string };
  truckId: string | null;
  active: boolean;
}

export interface Camion {
  name: string;
  plate: string;
  routeId: string | null;
  activeTripId: string | null;
  lastSeenAt: Timestamp | null;
  active: boolean;
}

export interface EtaColonia {
  minutes: number;
  passed: boolean;
  /** Distancia en línea recta del camión a la colonia, en metros. */
  meters: number;
}

export interface Recorrido {
  routeId: string;
  truckId: string;
  routeName: string;
  truckName: string;
  status: "active" | "finished";
  startedAt: Timestamp;
  endedAt: Timestamp | null;
  endedReason: "manual" | "auto" | null;
  lastLocation: (LatLng & { recordedAt: Timestamp }) | null;
  etas: Record<string, EtaColonia>;
}
