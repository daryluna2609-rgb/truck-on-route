// Principio IV: textos grandes, buen contraste (≥ 4.5:1) y botones grandes.
// Paleta de la app "Truck On Route" de Android: verde #019B43 / #0A7D2C sobre fondo crema.
// El verde vivo (#019B43) no llega a 4.5:1 con texto blanco, así que solo se usa en
// degradados y detalles; botones y textos usan el verde oscuro (#0A7D2C, 5.3:1).
export const colores = {
  texto: "#14201a",
  suave: "#4f5d55",
  fondo: "#f3efe8",
  tarjeta: "#ffffff",
  campo: "#f3f3f1",
  borde: "#dcd7cd",
  primario: "#0a7d2c",
  primarioVivo: "#019b43",
  primarioOscuro: "#075c20",
  primarioClaro: "#e2f3e7",
  textoPrimario: "#ffffff",
  aviso: "#7a4f00",
  fondoAviso: "#fff4d6",
  error: "#b71c1c",
  fondoError: "#fdeaea",
  naranja: "#e65100",
  camion: "#0d47a1",
  gris: "#e9e7e2",
  apagado: "#8a8f8c",
};

/** Degradado del encabezado, como el de la app de Android. */
export const degradado = `linear-gradient(90deg, ${colores.primarioVivo}, ${colores.primario})`;

export const texto = {
  enorme: 34,
  titulo: 26,
  subtitulo: 21,
  normal: 18,
  chico: 16,
};

export const espacio = { xs: 4, s: 8, m: 16, l: 24, xl: 32 };

export const radio = { s: 10, m: 14, l: 20, xl: 25 };

/** Altura mínima de cualquier elemento tocable (las guías piden ≥ 48 dp). */
export const ALTO_BOTON = 56;

export const sombra = {
  shadowColor: "#0f3d14",
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};
