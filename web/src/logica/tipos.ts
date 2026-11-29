export interface LatLng {
  lat: number;
  lng: number;
}

export interface EtaColonia {
  minutes: number;
  passed: boolean;
  /** Distancia en línea recta del camión a la colonia, en metros. */
  meters: number;
}
