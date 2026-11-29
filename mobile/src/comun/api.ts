import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

/**
 * Dirección del servidor (web/). En desarrollo se usa la misma PC que corre Expo, así el
 * teléfono la encuentra solo si está en la misma red Wi-Fi. EXPO_PUBLIC_API_URL la cambia.
 */
function urlBase(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "10.0.2.2";
  return `http://${host}:3000`;
}
export const API_URL = urlBase();

const CLAVE_TOKEN = "sesion";
let token: string | null = null;

export async function cargarToken(): Promise<string | null> {
  token = await SecureStore.getItemAsync(CLAVE_TOKEN).catch(() => null);
  return token;
}

export async function guardarToken(nuevo: string | null) {
  token = nuevo;
  if (nuevo) await SecureStore.setItemAsync(CLAVE_TOKEN, nuevo);
  else await SecureStore.deleteItemAsync(CLAVE_TOKEN).catch(() => {});
}

/** Error con un mensaje ya listo para mostrarse al usuario. */
export class ErrorApi extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const SIN_INTERNET = "No pudimos conectarnos. Revisa tu internet e intenta de nuevo.";

/** Se llama cuando el servidor dice que la sesión ya no es válida. */
let alVencerSesion: () => void = () => {};
export const onSesionVencida = (fn: () => void) => (alVencerSesion = fn);

export async function api<T>(ruta: string, opciones: { metodo?: string; datos?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${ruta}`, {
      method: opciones.metodo ?? "GET",
      headers: {
        Accept: "application/json",
        ...(opciones.datos !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: opciones.datos !== undefined ? JSON.stringify(opciones.datos) : undefined,
    });
  } catch {
    throw new ErrorApi(SIN_INTERNET, 0);
  }
  const cuerpo = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    if (res.status === 401 && token) alVencerSesion();
    throw new ErrorApi(cuerpo.error ?? "Algo salió mal. Intenta de nuevo en unos momentos.", res.status);
  }
  return cuerpo as T;
}
