// Simula el GPS del "Camión 1" recorriendo la ruta de ejemplo.
// Uso: npm run simular -- [segundosEntreEnvios] [url]
// Antes, inicia el recorrido del Camión 1 en el panel (Admin → Recorridos).
import { existsSync } from "node:fs";
import { TRAZO_EJEMPLO } from "./datosEjemplo.js";

if (existsSync(".secret.local")) process.loadEnvFile(".secret.local");
const token = process.env.CAMION_TOKEN;
const [seg = "3", url = "http://localhost:3000/api/gps/ubicacion"] = process.argv.slice(2);
if (!token) {
  console.error("No hay token. Corre primero: npm run db:setup");
  process.exit(1);
}

/** Puntos intermedios cada ~1/8 de segmento para que el marcador avance suave. */
function puntos(pasosPorSegmento = 8) {
  const salida = [];
  for (let i = 0; i < TRAZO_EJEMPLO.length - 1; i++) {
    const a = TRAZO_EJEMPLO[i];
    const b = TRAZO_EJEMPLO[i + 1];
    for (let k = 0; k < pasosPorSegmento; k++) {
      const t = k / pasosPorSegmento;
      salida.push({ lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t });
    }
  }
  salida.push(TRAZO_EJEMPLO[TRAZO_EJEMPLO.length - 1]);
  return salida;
}

for (const p of puntos()) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ...p, recordedAt: new Date().toISOString() }),
  });
  const cuerpo = await res.text();
  console.log(`${new Date().toLocaleTimeString()}  ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}  → ${res.status} ${cuerpo}`);
  if (res.status === 409) {
    console.error("El Camión 1 no tiene recorrido activo. Inícialo en Admin → Recorridos.");
    process.exit(1);
  }
  if (res.status >= 400) process.exit(1);
  await new Promise((r) => setTimeout(r, Number(seg) * 1000));
}
console.log("Recorrido simulado terminado.");
