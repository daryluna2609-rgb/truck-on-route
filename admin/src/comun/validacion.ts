import type { LatLng } from "./types";

export type Errores = Record<string, string>;

/** Área aproximada del municipio (igual que en functions/src/rutas/geo.ts). */
const AREA = { latMin: 20.05, latMax: 20.3, lngMin: -98.2, lngMax: -97.9 };
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function dentroDelMunicipio(p: LatLng): boolean {
  return p.lat >= AREA.latMin && p.lat <= AREA.latMax && p.lng >= AREA.lngMin && p.lng <= AREA.lngMax;
}

function nombre(valor: string, e: Errores, campo = "name") {
  const v = valor.trim();
  if (v.length < 2 || v.length > 80) e[campo] = "Escribe un nombre de 2 a 80 caracteres.";
}

export function validarColonia(
  c: { name: string; location: LatLng | null },
  nombresExistentes: string[],
): Errores {
  const e: Errores = {};
  nombre(c.name, e);
  if (nombresExistentes.some((n) => n.trim().toLowerCase() === c.name.trim().toLowerCase())) {
    e.name = "Ya existe una colonia con ese nombre.";
  }
  if (!c.location) e.location = "Marca el punto de referencia en el mapa.";
  else if (!dentroDelMunicipio(c.location)) e.location = "El punto está fuera de Huauchinango.";
  return e;
}

export function validarRuta(r: {
  name: string;
  coloniaIds: string[];
  path: LatLng[];
  days: number[];
  startTime: string;
}): Errores {
  const e: Errores = {};
  nombre(r.name, e);
  if (r.coloniaIds.length === 0) e.coloniaIds = "Elige al menos una colonia.";
  if (r.coloniaIds.length > 30) e.coloniaIds = "Una ruta puede cubrir máximo 30 colonias.";
  if (r.path.length < 2) e.path = "Dibuja el recorrido con al menos 2 puntos en el mapa.";
  else if (!r.path.every(dentroDelMunicipio)) e.path = "Hay puntos del recorrido fuera de Huauchinango.";
  if (r.days.length === 0) e.days = "Elige al menos un día de servicio.";
  if (!HORA.test(r.startTime)) e.startTime = "Escribe la hora en formato HH:MM, por ejemplo 07:00.";
  return e;
}

export function validarCamion(c: { name: string; plate: string }): Errores {
  const e: Errores = {};
  if (c.name.trim().length === 0 || c.name.trim().length > 40) {
    e.name = "Escribe el nombre o número del camión (máximo 40 caracteres).";
  }
  if (c.plate.trim().length === 0 || c.plate.trim().length > 40) e.plate = "Escribe las placas.";
  return e;
}
