// Íconos e ilustraciones SVG del panel (sin dependencias ni imágenes externas).

const svg = (d, extra = "") =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICONOS = {
  panel: svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h5v-6h4v6h5V10"/>', 'fill="currentColor" stroke-width="1.2"'),
  recorridos: svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="currentColor"/><circle cx="12" cy="10" r="2.6" fill="#0d6b3a" stroke="none"/>'),
  rutas: svg('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" fill="currentColor"/><path d="M9 4v13.5M15 6.5V20" stroke="#0d6b3a"/>'),
  colonias: svg('<path d="M2.5 11 12 3l9.5 8h-2.5v9H5v-9z" fill="currentColor"/><rect x="10" y="14" width="4" height="6" fill="#0d6b3a" stroke="none"/>'),
  camiones: svg('<path d="M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8z" fill="currentColor"/><circle cx="6" cy="17.5" r="2" fill="currentColor" stroke="#0d6b3a"/><circle cx="17" cy="17.5" r="2" fill="currentColor" stroke="#0d6b3a"/>'),
  administradores: svg('<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21c0-4.2 3.4-7 7.5-7s7.5 2.8 7.5 7z" fill="currentColor"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  campana: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  salir: svg('<path d="M14 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/>'),
  usuario: svg('<circle cx="12" cy="9" r="3.5"/><path d="M5.5 19.5c1.3-2.6 3.7-4 6.5-4s5.2 1.4 6.5 4"/><circle cx="12" cy="12" r="10"/>'),
  mas: svg('<path d="M12 5v14M5 12h14"/>'),
  flecha: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  derecha: svg('<path d="M9 6l6 6-6 6"/>'),
  pin: svg('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="currentColor" stroke="none"/><circle cx="12" cy="10" r="2.6" fill="#fff" stroke="none"/>'),
  reloj: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  correo: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  candado: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  escudo: svg('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z" fill="currentColor" stroke="none"/><path d="m8.5 12 2.5 2.5 4.5-5" stroke="#fff"/>'),
};

/** Línea decorativa tipo "tendencia" para las tarjetas de indicadores. */
export const tendencia = (color) =>
  `<svg class="tendencia" viewBox="0 0 60 24" width="56" height="22" aria-hidden="true"><path d="M2 18c6 0 8-9 15-9s8 8 15 8 10-13 26-14" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/></svg>`;

/** Árbol redondo para las escenas. */
const arbol = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <rect x="-3" y="10" width="6" height="26" rx="2" fill="#7a5a3a"/>
  <circle cx="0" cy="0" r="20" fill="#4cb860"/><circle cx="-9" cy="8" r="13" fill="#3aa54e"/><circle cx="8" cy="-6" r="10" fill="#6cd27c"/></g>`;

/** Camión recolector visto de 3/4 (cabina blanca, caja verde con reciclaje). */
export function camionSVG({ ancho = 300, cara = false } = {}) {
  const ojos = cara
    ? `<circle cx="52" cy="78" r="5" fill="#1d2b24"/><circle cx="76" cy="78" r="5" fill="#1d2b24"/><circle cx="53.5" cy="76.5" r="1.6" fill="#fff"/><circle cx="77.5" cy="76.5" r="1.6" fill="#fff"/>
       <path d="M56 92q8 7 16 0" stroke="#1d2b24" stroke-width="3" fill="#e84a4a" stroke-linecap="round"/>`
    : "";
  return `<svg class="camion-svg" viewBox="0 0 280 170" width="${ancho}" aria-hidden="true">
    <ellipse cx="150" cy="158" rx="130" ry="9" fill="#000" opacity=".12"/>
    <!-- caja -->
    <path d="M112 30h128q14 0 18 12l10 74H112z" fill="#2fae4f"/>
    <path d="M112 30h128q14 0 18 12l3 22H112z" fill="#46c766"/>
    <path d="M118 116h150v14H118z" fill="#1f8c3c"/>
    <g transform="translate(190 76)" fill="#fff" opacity=".95">
      ${[0, 120, 240].map((g) => `<g transform="rotate(${g})"><path d="M-10 -14 L2 -14 L9 -2 L4 1 L-1 -8 L-7 -8 Z"/><path d="M12 -6 L4 4 L15 4 Z"/></g>`).join("")}
    </g>
    <!-- cabina -->
    <path d="M30 56q2-16 18-18h58q8 0 8 8v84H26z" fill="#fff"/>
    <path d="M38 50q2-6 9-6h50q5 0 5 5v30H34z" fill="#9fd4f2"/>
    <path d="M40 52q2-4 7-4h22l-14 28H36z" fill="#d6eefb" opacity=".8"/>
    <rect x="20" y="96" width="94" height="22" rx="4" fill="#eef1f0"/>
    <rect x="28" y="102" width="44" height="10" rx="3" fill="#c3cbc7"/>
    <rect x="16" y="84" width="10" height="12" rx="3" fill="#ffd34d"/>
    ${ojos}
    <!-- llantas -->
    ${[64, 182, 228].map((x) => `<circle cx="${x}" cy="134" r="20" fill="#26302b"/><circle cx="${x}" cy="134" r="9" fill="#b9c2bd"/>`).join("")}
  </svg>`;
}

/** Escena del encabezado: camión con árboles. */
export const escenaBienvenida = () => `<div class="escena" aria-hidden="true">
  <svg class="escena-fondo" viewBox="0 0 380 200" preserveAspectRatio="xMidYMax slice">
    <ellipse cx="200" cy="200" rx="220" ry="40" fill="#d8f3df"/>
    ${arbol(40, 140, 0.9)}${arbol(340, 128, 1.15)}
  </svg>
  ${camionSVG({ ancho: 260 })}
</div>`;

/** Escena del acceso: camión en carretera. */
export const escenaCarretera = () => `<div class="escena-carretera" aria-hidden="true">
  <svg viewBox="0 0 420 220" preserveAspectRatio="xMidYMax slice">
    <path d="M0 150q120-40 220-20t200-10v100H0z" fill="#3aa54e"/>
    <path d="M60 220q90-80 360-70v30q-250-5-300 40z" fill="#3b4a46"/>
    <path d="M110 214q90-62 310-58" stroke="#fff" stroke-width="3" stroke-dasharray="16 12" fill="none"/>
    ${arbol(36, 132, 1)}${arbol(380, 108, 0.9)}${arbol(300, 112, 0.7)}
  </svg>
  <div class="camion-carretera">${camionSVG({ ancho: 190 })}</div>
</div>`;

/** Ilustración para "Ningún camión activo". */
export const escenaSinCamiones = () => `<div class="escena-vacia" aria-hidden="true">
  <span class="burbuja"></span>${camionSVG({ ancho: 150, cara: true })}</div>`;
