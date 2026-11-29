// Datos de EJEMPLO para emuladores y pruebas. Reemplazar por las rutas reales del piloto
// (trazos y colonias levantados en campo) antes de usar en producción.
export const COLONIAS_EJEMPLO = [
  { id: "centro", name: "Centro (ejemplo)", location: { lat: 20.1753, lng: -98.0525 } },
  { id: "norte", name: "Norte (ejemplo)", location: { lat: 20.1815, lng: -98.0509 } },
  { id: "oriente", name: "Oriente (ejemplo)", location: { lat: 20.1838, lng: -98.0441 } },
];

export const TRAZO_EJEMPLO = [
  { lat: 20.1712, lng: -98.0538 },
  { lat: 20.1753, lng: -98.0525 },
  { lat: 20.1790, lng: -98.0517 },
  { lat: 20.1815, lng: -98.0509 },
  { lat: 20.1829, lng: -98.0478 },
  { lat: 20.1838, lng: -98.0441 },
];

export const RUTA_EJEMPLO = {
  id: "ruta-centro",
  name: "Centro – Oriente (ejemplo)",
  coloniaIds: COLONIAS_EJEMPLO.map((c) => c.id),
  path: TRAZO_EJEMPLO,
  schedule: { days: [1, 3, 5], startTime: "07:00" },
};
