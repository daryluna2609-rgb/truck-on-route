import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSesion } from "../../auth/AuthContext";
import { Encabezado } from "../../comun/Encabezado";
import { colores } from "../../comun/tema";
import { Icono, type NombreIcono } from "../../comun/ui";

const icono = (nombre: NombreIcono) =>
  function IconoPestana({ color }: { color: ColorValue }) {
    return <Icono nombre={nombre} tamano={28} color={String(color)} />;
  };

/**
 * Cuatro pestañas grandes: lo que el ciudadano necesita siempre está a un toque. Es la única
 * navegación principal (sin un menú lateral que repita lo mismo).
 */
export default function PestanasLayout() {
  const { bottom } = useSafeAreaInsets();
  const { usuario } = useSesion();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        header: ({ options }) => (
          <Encabezado titulo={route.name === "index" ? undefined : options.headerTitle?.toString() ?? options.title} nombre={usuario?.nombre} />
        ),
        tabBarActiveTintColor: colores.primarioOscuro,
        tabBarInactiveTintColor: colores.suave,
        tabBarActiveBackgroundColor: colores.limaClaro,
        tabBarLabelStyle: { fontSize: 14, fontWeight: "700" },
        tabBarItemStyle: { borderRadius: 18, marginHorizontal: 4 },
        tabBarStyle: {
          height: 74 + bottom,
          paddingTop: 8,
          paddingBottom: 8 + bottom,
          paddingHorizontal: 6,
          backgroundColor: colores.tarjeta,
          borderTopWidth: 0,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          shadowColor: "#14462d",
          shadowOpacity: 0.1,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
        },
        sceneStyle: { backgroundColor: colores.fondo },
      })}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio", tabBarIcon: icono("home") }} />
      <Tabs.Screen name="rutas" options={{ title: "Rutas", headerTitle: "Rutas y horarios", tabBarIcon: icono("map") }} />
      <Tabs.Screen
        name="ajustes"
        options={{ title: "Mi colonia", headerTitle: "Mi colonia y avisos", tabBarIcon: icono("location-on") }}
      />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", headerTitle: "Mi perfil", tabBarIcon: icono("person") }} />
    </Tabs>
  );
}
