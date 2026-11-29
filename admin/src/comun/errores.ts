const MENSAJES: Record<string, string> = {
  "auth/invalid-credential": "Correo o contraseña incorrectos.",
  "auth/invalid-email": "El correo no es válido.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
  "auth/network-request-failed": "No hay conexión a internet. Revisa tu conexión.",
  "permission-denied": "Tu cuenta no tiene permiso para hacer esto.",
  unavailable: "No hay conexión con el servidor. Intenta de nuevo.",
};

export const MENSAJE_GENERICO = "Algo salió mal. Intenta de nuevo en unos momentos.";

// Las funciones callables ya responden con mensajes en español pensados para mostrarse.
const CODIGOS_FUNCIONES_CON_MENSAJE = new Set([
  "functions/invalid-argument",
  "functions/failed-precondition",
  "functions/not-found",
  "functions/permission-denied",
  "functions/unauthenticated",
]);

export function mensajeDeError(error: unknown): string {
  if (typeof error !== "object" || error === null) return MENSAJE_GENERICO;
  const { code, message } = error as { code?: unknown; message?: unknown };
  const codigo = typeof code === "string" ? code : "";
  if (CODIGOS_FUNCIONES_CON_MENSAJE.has(codigo) && typeof message === "string") return message;
  return MENSAJES[codigo] ?? MENSAJES[codigo.replace(/^\w+\//, "")] ?? MENSAJE_GENERICO;
}
