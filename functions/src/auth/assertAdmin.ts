import { HttpsError } from "firebase-functions/v2/https";

interface AuthContexto {
  uid: string;
  token: Record<string, unknown>;
}

/** Principio I: toda operación de administración se valida aquí, en el backend. */
export function assertAdmin(auth: AuthContexto | undefined): string {
  if (!auth) throw new HttpsError("unauthenticated", "Inicia sesión para continuar.");
  if (auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "Solo un administrador puede hacer esta acción.");
  }
  return auth.uid;
}
