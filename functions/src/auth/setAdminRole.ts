import { HttpsError, onCall } from "firebase-functions/v2/https";
import { auth } from "../firebase.js";
import { assertAdmin } from "./assertAdmin.js";

export const setAdminRole = onCall(async (req) => {
  const uid = assertAdmin(req.auth);
  const { email, admin } = (req.data ?? {}) as { email?: unknown; admin?: unknown };
  if (typeof email !== "string" || typeof admin !== "boolean") {
    throw new HttpsError("invalid-argument", "Indica un correo y si será administrador.");
  }

  const usuario = await auth.getUserByEmail(email.trim().toLowerCase()).catch(() => null);
  if (!usuario) throw new HttpsError("not-found", "No existe una cuenta con ese correo.");
  if (usuario.uid === uid && !admin) {
    throw new HttpsError("invalid-argument", "No puedes quitarte el rol de administrador a ti mismo.");
  }

  await auth.setCustomUserClaims(usuario.uid, { ...usuario.customClaims, admin });
  return { ok: true };
});
