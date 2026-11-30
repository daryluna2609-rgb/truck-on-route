import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colores, degradado, espacio, radio, texto } from "./tema";
import { Icono } from "./ui";

export function saludoDelDia(ahora = new Date()): string {
  const h = ahora.getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

/** Primer nombre para el saludo: "María López" → "María". */
export function primerNombre(nombre: string | null | undefined): string | null {
  return nombre?.trim().split(/\s+/)[0] || null;
}

/**
 * Encabezado verde oscuro con esquinas redondeadas, como la barra lateral del panel.
 * En Inicio muestra la marca (el saludo va en la tarjeta de bienvenida); en las demás
 * pestañas, el título. A la derecha: Ayuda y la inicial del usuario (abre su perfil).
 */
export function Encabezado({ titulo, nombre }: { titulo?: string; nombre?: string | null }) {
  const { top } = useSafeAreaInsets();
  const quien = primerNombre(nombre);
  return (
    <View style={[s.caja, { paddingTop: top + espacio.m }]}>
      {titulo ? (
        <Text style={[s.titulo, { flex: 1 }]} accessibilityRole="header">
          {titulo}
        </Text>
      ) : (
        <View style={s.marcaFila} accessible accessibilityLabel="Truck on Route, Huauchinango">
          <View style={s.logo}>
            <Icono nombre="local-shipping" tamano={28} color={colores.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.marca}>Truck on Route</Text>
            <Text style={s.lugar}>Huauchinango</Text>
          </View>
        </View>
      )}
      <Pressable
        onPress={() => router.push("/ayuda")}
        accessibilityRole="button"
        accessibilityLabel="Ayuda"
        hitSlop={8}
        style={({ pressed }) => [s.redondo, pressed && { backgroundColor: "rgba(255,255,255,0.3)" }]}
      >
        <Icono nombre="help-outline" tamano={26} color="#fff" />
      </Pressable>
      <Pressable
        onPress={() => router.navigate("/perfil")}
        accessibilityRole="button"
        accessibilityLabel="Mi perfil"
        hitSlop={8}
        style={({ pressed }) => [s.avatar, pressed && { opacity: 0.85 }]}
      >
        {quien ? <Text style={s.inicial}>{quien[0].toUpperCase()}</Text> : <Icono nombre="person" tamano={26} color={colores.primario} />}
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  caja: {
    backgroundColor: colores.primarioOscuro,
    experimental_backgroundImage: degradado,
    borderBottomLeftRadius: radio.xl,
    borderBottomRightRadius: radio.xl,
    paddingHorizontal: espacio.m + 4,
    paddingBottom: espacio.m + 2,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s + 2,
  },
  marcaFila: { flex: 1, flexDirection: "row", alignItems: "center", gap: espacio.s + 4 },
  logo: { width: 48, height: 48, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  marca: { color: "#fff", fontSize: texto.normal + 1, fontWeight: "800" },
  lugar: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontWeight: "500" },
  titulo: { color: "#fff", fontSize: texto.titulo - 2, fontWeight: "800" },
  redondo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 3,
    borderColor: colores.lima,
  },
  inicial: { color: colores.primario, fontSize: texto.normal + 2, fontWeight: "800" },
});
