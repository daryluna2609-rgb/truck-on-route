// Utilidades compartidas: llamadas a la API, textos y mapas.

const banner = () => document.getElementById("sin-conexion");

/** Llama a la API. Las consultas GET se guardan para mostrarlas si se pierde el internet. */
export async function api(ruta, { metodo = "GET", datos } = {}) {
  let res;
  try {
    res = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: datos ? { "Content-Type": "application/json" } : {},
      body: datos ? JSON.stringify(datos) : undefined,
      credentials: "same-origin",
    });
  } catch {
    banner().hidden = false;
    const guardado = metodo === "GET" && leerCache(ruta);
    if (guardado) return guardado;
    throw new Error("No hay conexión a internet. Revisa tu conexión e intenta de nuevo.");
  }
  banner().hidden = true;
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(cuerpo.error ?? "Algo salió mal. Intenta de nuevo en unos minutos.");
    e.status = res.status;
    throw e;
  }
  if (metodo === "GET") guardarCache(ruta, cuerpo);
  return cuerpo;
}

function leerCache(ruta) {
  try {
    return JSON.parse(localStorage.getItem(`cache:${ruta}`) ?? "null");
  } catch {
    return null;
  }
}
function guardarCache(ruta, valor) {
  try {
    localStorage.setItem(`cache:${ruta}`, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento disponible: la página sigue funcionando, solo sin respaldo.
  }
}

export const sinConexion = () => !banner().hidden;

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

export const DIAS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const DIAS_CORTOS = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function textoHorario(dias, hora) {
  return `${dias.map((d) => DIAS_CORTOS[d]).join(", ")} · ${hora} h`;
}

/** Próximo día de recolección a partir de ahora. */
export function proximaRecoleccion(dias, hora, ahora = new Date()) {
  const [h, m] = hora.split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const f = new Date(ahora);
    f.setDate(f.getDate() + i);
    f.setHours(h, m, 0, 0);
    const iso = f.getDay() === 0 ? 7 : f.getDay();
    if (dias.includes(iso) && f > ahora) {
      const cuando = i === 0 ? "Hoy" : i === 1 ? "Mañana" : DIAS[iso];
      return `${cuando} a las ${hora} h`;
    }
  }
  return null;
}

export const horaCorta = (f) => new Date(f).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
export const fechaLarga = (f) =>
  new Date(f).toLocaleString("es-MX", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Igual que la app: más de 2 minutos sin datos y la ubicación deja de ser actual. */
export const MAX_ANTIGUEDAD_MS = 2 * 60_000;

export function estadoUbicacion(vivo) {
  if (!vivo?.activo) return { clase: "nada", texto: "No hay recorrido activo en este momento." };
  if (!vivo.ubicacion) {
    return { clase: "viejo", texto: "El recorrido inició, pero aún no recibimos la ubicación del camión." };
  }
  const hora = horaCorta(vivo.ubicacion.registrada);
  if (sinConexion()) return { clase: "viejo", texto: `Sin internet. Última ubicación conocida a las ${hora}.` };
  if (Date.now() - new Date(vivo.ubicacion.registrada).getTime() > MAX_ANTIGUEDAD_MS) {
    return { clase: "viejo", texto: `Ubicación no actualizada. Última actualización a las ${hora}.` };
  }
  return { clase: "vivo", texto: `Camión en camino · ubicación actualizada a las ${hora}.` };
}

export function textoEta(eta) {
  if (!eta) return null;
  if (eta.passed) return "Ya pasó";
  if (eta.minutes <= 1) return "Llegando";
  return `Aprox. ${eta.minutes} min`;
}

// ---------- Mapas (Leaflet + OpenStreetMap, sin costo) ----------

export const CENTRO_HUAUCHINANGO = [20.1765, -98.0505];

export function crearMapa(elemento, { zoom = 15 } = {}) {
  const mapa = L.map(elemento).setView(CENTRO_HUAUCHINANGO, zoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "© OpenStreetMap",
  }).addTo(mapa);
  return mapa;
}

const icono = (emoji, tam = 30) =>
  L.divIcon({ html: `<span style="font-size:${tam}px;line-height:1">${emoji}</span>`, className: "", iconSize: [tam, tam], iconAnchor: [tam / 2, tam / 2] });
export const ICONO_CAMION = icono("🚛", 34);
export const ICONO_CASA = icono("🏠", 26);

export function marcadorColonia(c, mia) {
  return L.circleMarker([c.lat, c.lng], {
    radius: mia ? 11 : 8,
    color: mia ? "#b71c1c" : "#1b5e20",
    weight: 3,
    fillColor: "#fff",
    fillOpacity: 1,
  }).bindTooltip(esc(c.nombre) + (mia ? " (tu colonia)" : ""));
}

export const trazoRuta = (trazo) => L.polyline(trazo.map((p) => [p.lat, p.lng]), { color: "#1b5e20", weight: 5, opacity: 0.75 });

export function mensajeError(contenedor, err) {
  contenedor.innerHTML = `<p class="error" role="alert">${esc(err.message)}</p>`;
}
