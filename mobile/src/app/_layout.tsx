import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AuthProvider, useSesion } from "../auth/AuthContext";
import { colores, texto } from "../comun/tema";
import { Cargando } from "../comun/ui";
import { renovarAvisos, useAvisos } from "../notificaciones/avisos";

function Navegacion() {
  const { usuario, preferencias, iniciando } = useSesion();
  const conAvisos = !!usuario && !!preferencias?.notificaciones && !!preferencias.coloniaId;
  useAvisos(conAvisos);

  useEffect(() => {
    if (conAvisos) renovarAvisos();
  }, [conAvisos]);

  if (iniciando) return <Cargando />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: colores.textoPrimario,
        headerTitleStyle: { fontSize: texto.subtitulo, fontWeight: "700" },
        headerBackTitle: "Atrás",
        contentStyle: { backgroundColor: colores.fondo },
      }}
    >
      {/* FR-002a: sin sesión solo existen las pantallas de acceso. */}
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="registro" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="rutas/[id]" options={{ title: "Ruta" }} />
        <Stack.Screen name="ayuda" options={{ title: "Ayuda" }} />
      </Stack.Protected>
      {/* Se puede leer con o sin sesión: hay que conocerlo antes de registrarse. */}
      <Stack.Screen name="privacidad" options={{ title: "Aviso de privacidad" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Navegacion />
    </AuthProvider>
  );
}
