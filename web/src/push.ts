import { ejecutar, filas } from "./db.js";

const URL_EXPO = "https://exp.host/--/api/v2/push/send";

/**
 * Manda la notificación a todos los teléfonos del usuario con el servicio gratuito Expo Push.
 * Si falla (sin internet en el servidor, token vencido) el aviso igual queda en MySQL y la
 * app lo muestra al consultar /api/avisos.
 */
export async function enviarPush(usuarioId: string, aviso: { title: string; body: string; data: Record<string, string> }) {
  const tokens = await filas<{ token: string }>("SELECT token FROM push_tokens WHERE usuario_id = ?", [usuarioId]);
  if (tokens.length === 0) return;
  const res = await fetch(URL_EXPO, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(
      tokens.map((t) => ({ to: t.token, ...aviso, sound: "default", priority: "high", channelId: "avisos" })),
    ),
  });
  const { data } = (await res.json()) as { data?: { status: string; details?: { error?: string } }[] };
  // Teléfonos que desinstalaron la app o cerraron sesión: se borran sus tokens.
  for (const [i, r] of (data ?? []).entries()) {
    if (r.details?.error === "DeviceNotRegistered") {
      await ejecutar("DELETE FROM push_tokens WHERE token = ?", [tokens[i].token]);
    }
  }
}
