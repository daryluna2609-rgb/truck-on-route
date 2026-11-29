import { Tabs } from "expo-router";
import { useState } from "react";
import type { ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Encabezado } from "../../comun/Encabezado";
import { Menu } from "../../comun/Menu";
import { colores } from "../../comun/tema";
import { Icono, type NombreIcono } from "../../comun/ui";

const icono = (nombre: NombreIcono) =>
  function IconoPestana({ color }: { color: ColorValue }) {
    return <Icono nombre={nombre} tamano={28} color={String(color)} />;
  };

/** Cuatro pestañas grandes: lo que el ciudadano necesita siempre está a un toque. */
export default function PestanasLayout() {
  const { bottom } = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={({ route }) => ({
          header: ({ options }) => (
            <Encabezado titulo={route.name === "index" ? undefined : options.title} alAbrirMenu={() => setMenu(true)} />
          ),
          tabBarActiveTintColor: colores.primario,
          tabBarInactiveTintColor: colores.suave,
          tabBarActiveBackgroundColor: colores.primarioClaro,
          tabBarLabelStyle: { fontSize: 14, fontWeight: "700" },
          tabBarItemStyle: { borderRadius: 16, marginHorizontal: 4 },
          tabBarStyle: { height: 72 + bottom, paddingTop: 6, paddingBottom: 8 + bottom, backgroundColor: colores.tarjeta },
          sceneStyle: { backgroundColor: colores.fondo },
        })}
      >
        <Tabs.Screen name="index" options={{ title: "Inicio", tabBarIcon: icono("home") }} />
        <Tabs.Screen name="rutas" options={{ title: "Rutas", tabBarIcon: icono("map") }} />
        <Tabs.Screen name="ajustes" options={{ title: "Mi colonia", tabBarIcon: icono("notifications") }} />
        <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: icono("person") }} />
      </Tabs>
      <Menu visible={menu} alCerrar={() => setMenu(false)} />
    </>
  );
}
