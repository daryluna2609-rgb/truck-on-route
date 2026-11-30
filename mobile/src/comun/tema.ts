// Principio IV: textos grandes, buen contraste (≥ 4.5:1) y botones grandes.
// Misma paleta que el panel de administración (web/public/estilos.css): verde bosque con
// acentos lima y tarjetas blancas sobre fondo verde muy claro. Botones y textos verdes usan
// #0f7a3f (5.4:1 con blanco); el verde lima solo decora (degradados, pastillas, líneas).
export const colores = {
  texto: "#14211a",
  suave: "#4f5d55",
  fondo: "#eef5f0",
  tarjeta: "#ffffff",
  campo: "#eaf1fb",
  bordeCampo: "#d4e2f5",
  borde: "#e2ebe5",
  primario: "#0f7a3f",
  primarioVivo: "#17894a",
  primarioOscuro: "#0b5f33",
  primarioClaro: "#e3f7ea",
  lima: "#6ee38f",
  limaClaro: "#c9f5d6",
  textoPrimario: "#ffffff",
  aviso: "#7a4f00",
  fondoAviso: "#fff3db",
  error: "#b71c1c",
  fondoError: "#fdeaea",
  naranja: "#e65100",
  camion: "#1f5fc0",
  gris: "#edf2ee",
  apagado: "#8a8f8c",
};

/** Fondos de los círculos de íconos, como los indicadores del panel. */
export const circulos = {
  verde: { fondo: "#d9f5e2", icono: "#17894a", linea: "#2fbf5b" },
  morado: { fondo: "#ebe4fe", icono: "#6a4bd8", linea: "#8b6cf0" },
  ambar: { fondo: "#ffefc9", icono: "#c77a00", linea: "#f5a623" },
  rojo: { fondo: "#ffe1d8", icono: "#d84a3a", linea: "#f0564a" },
  azul: { fondo: "#dde9fd", icono: "#2a6fd6", linea: "#3b8cf0" },
} as const;
export type TonoCirculo = keyof typeof circulos;

/** Degradado verde oscuro del encabezado y la barra lateral del panel. */
export const degradado = "linear-gradient(160deg, #0b5f33 0%, #12804a 60%, #17894a 100%)";
/** Pastilla lima del elemento activo (como "Panel" en el menú del panel). */
export const degradadoLima = "linear-gradient(90deg, #8ff0a8, #6ee38f)";

export const texto = {
  enorme: 34,
  titulo: 26,
  subtitulo: 21,
  normal: 18,
  chico: 16,
};

export const espacio = { xs: 4, s: 8, m: 16, l: 24, xl: 32 };

export const radio = { s: 10, m: 14, l: 20, xl: 28 };

/** Altura mínima de cualquier elemento tocable (las guías piden ≥ 48 dp). */
export const ALTO_BOTON = 56;

export const sombra = {
  shadowColor: "#14462d",
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};
