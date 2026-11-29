// Principio IV: el usuario nunca ve errores técnicos, solo qué pasó y qué hacer.
export const MENSAJE_GENERICO = "Algo salió mal. Intenta de nuevo en unos momentos.";

/** El servidor ya responde mensajes en español; cualquier otra cosa se cambia por uno genérico. */
export function mensajeDeError(error: unknown): string {
  if (typeof error === "object" && error !== null && "status" in error && error instanceof Error) {
    return error.message;
  }
  return MENSAJE_GENERICO;
}
