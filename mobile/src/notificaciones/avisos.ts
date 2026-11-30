import { isRunningInExpoGo } from "expo";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Device from "expo-device";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { Alert, AppState, Platform } from "react-native";
import { api } from "../comun/api";
import type { Aviso } from "../comun/types";

/**
 * Los avisos llegan por dos caminos:
 * 1. Push (Expo Push): llega aunque la app esté cerrada. Requiere un build de la app con
 *    proyecto EAS configurado (ver mobile/README-avisos.md).
 * 2. Respaldo: con la app abierta se consulta /api/avisos y se muestra una notificación local.
 *    Funciona también en Expo Go.
 */

// Desde el SDK 53, Expo Go para Android no trae los módulos nativos de notificaciones y la
// app truena al importarlos; ahí los avisos se muestran como alerta dentro de la app.
// Además del chequeo de Expo Go, el require va en try/catch: si a otro cliente le falta
// algún módulo nativo (p. ej. ExpoTopicSubscriptionModule), la app sigue sin notificaciones.
const enExpoGo = isRunningInExpoGo() || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
function cargarNotificaciones(): typeof import("expo-notifications") | null {
  if (Platform.OS === "android" && enExpoGo) return null;
  try {
    return require("expo-notifications");
  } catch {
    return null;
  }
}
const Notifications = cargarNotificaciones();

Notifications?.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let pushToken: string | null = null;

async function prepararCanal() {
  if (Notifications && Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("avisos", {
      name: "Camión cerca",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: "#1B5E20",
    });
  }
}

/**
 * Pide el permiso (solo cuando el usuario activa los avisos) y registra el teléfono para push.
 * Devuelve false si el usuario negó el permiso.
 */
export async function activarAvisos(): Promise<boolean> {
  if (!Notifications) return true; // Expo Go: solo alertas con la app abierta
  await prepararCanal();
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== "granted") return false;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (Device.isDevice && projectId) {
    try {
      pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      await api("/push-token", { metodo: "POST", datos: { token: pushToken } });
    } catch {
      // Expo Go o sin servicio de push: quedan los avisos con la app abierta.
    }
  }
  return true;
}

/** Al abrir la app: si ya hay permiso, vuelve a registrar el teléfono sin preguntar nada. */
export async function renovarAvisos() {
  if (!Notifications) return;
  const { status } = await Notifications.getPermissionsAsync().catch(() => ({ status: "denied" }));
  if (status === "granted") await activarAvisos().catch(() => {});
}

export async function quitarPushDeEsteTelefono(): Promise<string | null> {
  const t = pushToken;
  pushToken = null;
  return t;
}

const CADA_MS = 10_000;

/** Respaldo con la app abierta: consulta avisos nuevos y los muestra como notificación. */
export function useAvisos(activo: boolean) {
  const desde = useRef(new Date().toISOString());
  const vistos = useRef(new Set<string>());

  useEffect(() => {
    if (!activo) return;
    prepararCanal();

    async function revisar() {
      if (AppState.currentState !== "active") return;
      try {
        const avisos = await api<Aviso[]>(`/avisos?desde=${encodeURIComponent(desde.current)}`);
        for (const a of avisos) {
          desde.current = a.enviado;
          if (vistos.current.has(a.recorridoId)) continue;
          vistos.current.add(a.recorridoId);
          if (!Notifications) {
            Alert.alert(`🚛 ${a.title}`, a.body, [
              { text: "Cerrar", style: "cancel" },
              { text: "Ver ruta", onPress: () => router.push(`/rutas/${a.rutaId}`) },
            ]);
            continue;
          }
          // Si ya llegó por push, no se repite: el push trae el mismo recorrido.
          const yaMostrado = (await Notifications.getPresentedNotificationsAsync()).some(
            (n) => n.request.content.data?.recorridoId === a.recorridoId,
          );
          if (yaMostrado) continue;
          await Notifications.scheduleNotificationAsync({
            content: { title: `🚛 ${a.title}`, body: a.body, data: { rutaId: a.rutaId, recorridoId: a.recorridoId } },
            trigger: Platform.OS === "android" ? { channelId: "avisos" } : null,
          });
        }
      } catch {
        // Sin internet: se intenta otra vez en el siguiente ciclo.
      }
    }
    revisar();
    const t = setInterval(revisar, CADA_MS);
    return () => clearInterval(t);
  }, [activo]);

  // Tocar la notificación abre el mapa de la ruta.
  useEffect(() => {
    if (!Notifications) return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const rutaId = r.notification.request.content.data?.rutaId;
      if (typeof rutaId === "string") router.push(`/rutas/${rutaId}`);
    });
    return () => sub.remove();
  }, []);
}
