// Lo que responde el servidor de web/ (MySQL). Ver web/src/ciudadano.ts.
export interface LatLng {
  lat: number;
  lng: number;
}

export interface Horario {
  days: number[];
  startTime: string;
}

export interface Colonia {
  id: string;
  nombre: string;
  lat: number;
  lng: number;
}

export interface Ruta {
  id: string;
  nombre: string;
  dias: number[];
  horaInicio: string;
  trazo: LatLng[];
  camion: { id: string; nombre: string; placas: string } | null;
  colonias: Colonia[];
}

export interface EtaColonia {
  minutes: number;
  passed: boolean;
  meters: number;
}

export type EnVivo =
  | { activo: false }
  | {
      activo: true;
      recorridoId: string;
      camion: { id: string; nombre: string };
      inicio: string;
      ubicacion: (LatLng & { registrada: string }) | null;
      etas: Record<string, EtaColonia>;
    };

export interface Inicio {
  colonia: Colonia | null;
  rutas: {
    id: string;
    nombre: string;
    dias: number[];
    horaInicio: string;
    /** Colonias en orden de paso. */
    colonias: { id: string; nombre: string }[];
    enVivo: EnVivo;
  }[];
}

export interface Preferencias {
  coloniaId: string | null;
  notificaciones: boolean;
}

export interface Perfil {
  correo: string;
  nombre: string | null;
  telefono: string | null;
}

export interface Aviso {
  title: string;
  body: string;
  enviado: string;
  rutaId: string;
  recorridoId: string;
}

export const horarioDe = (r: { dias: number[]; horaInicio: string }): Horario => ({
  days: r.dias,
  startTime: r.horaInicio,
});
