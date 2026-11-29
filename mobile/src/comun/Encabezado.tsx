import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colores, degradado, espacio, radio, texto } from "./tema";
import { Icono } from "./ui";

/**
 * Encabezado verde con degradado y esquinas inferiores redondeadas, como el de la app de
 * Android. En Inicio muestra la marca; en las demás pestañas, el título de la pantalla.
 */
export function Encabezado({ titulo, alAbrirMenu }: { titulo?: string; alAbrirMenu: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[s.caja, { paddingTop: top + espacio.m }]}>
      {titulo ? (
        <Text style={s.titulo} accessibilityRole="header">
          {titulo}
        </Text>
      ) : (
        <View accessible accessibilityRole="header" accessibilityLabel="Truck on Rute">
          <Text style={s.marca}>TRUCK</Text>
          <Text style={s.submarca}>ON RUTE</Text>
        </View>
      )}
      <Pressable
        onPress={alAbrirMenu}
        accessibilityRole="button"
        accessibilityLabel="Abrir menú"
        hitSlop={8}
        style={({ pressed }) => [s.menu, pressed && { backgroundColor: "rgba(255,255,255,0.18)" }]}
      >
        <Icono nombre="menu" tamano={32} color="#fff" />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  caja: {
    backgroundColor: colores.primario,
    experimental_backgroundImage: degradado,
    borderBottomLeftRadius: radio.l,
    borderBottomRightRadius: radio.l,
    paddingHorizontal: espacio.l,
    paddingBottom: espacio.m + 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  marca: { color: "#fff", fontSize: 24, fontWeight: "900", letterSpacing: 1 },
  submarca: { color: "#fff", fontSize: texto.chico, fontWeight: "600", letterSpacing: 2 },
  titulo: { color: "#fff", fontSize: texto.titulo, fontWeight: "800", flex: 1 },
  menu: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
});
