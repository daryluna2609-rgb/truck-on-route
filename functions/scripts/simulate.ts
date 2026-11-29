// Simula el dispositivo GPS de un camión recorriendo la ruta de ejemplo.
// Uso: npm run simulate -- <deviceToken> [url] [segundosEntreEnvios]
import { TRAZO_EJEMPLO } from "./datosEjemplo.js";

const [token, url = "http://127.0.0.1:5001/demo-truck-on-rute/us-central1/ingestLocation", seg = "5"] =
  process.argv.slice(2);
if (!token) {
  console.error("Uso: npm run simulate -- <deviceToken> [url] [segundosEntreEnvios]");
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
  console.log(`${new Date().toLocaleTimeString()}  ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}  → ${res.status}`);
  if (res.status >= 400 && res.status < 500) {
    console.error(await res.text());
    process.exit(1);
  }
  await new Promise((r) => setTimeout(r, Number(seg) * 1000));
}
console.log("Recorrido simulado terminado.");
