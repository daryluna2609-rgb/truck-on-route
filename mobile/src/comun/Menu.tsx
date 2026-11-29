import { router, type Href } from "expo-router";
import { Alert, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSesion } from "../auth/AuthContext";
import { colores, degradado, espacio, radio, texto } from "./tema";
import { Icono, type NombreIcono } from "./ui";

const OPCIONES: { titulo: string; icono: NombreIcono; ruta: Href }[] = [
  { titulo: "Inicio", icono: "home", ruta: "/" },
  { titulo: "Rutas y horarios", icono: "map", ruta: "/rutas" },
  { titulo: "Mi colonia y avisos", icono: "notifications", ruta: "/ajustes" },
  { titulo: "Mi perfil", icono: "person", ruta: "/perfil" },
  { titulo: "Ayuda", icono: "help-outline", ruta: "/ayuda" },
];

/**
 * Menú lateral como el de la app de Android. No incluye "Gestión de usuarios": la
 * administración vive en el panel web y el servidor valida el rol (Principio I).
 */
export function Menu({ visible, alCerrar }: { visible: boolean; alCerrar: () => void }) {
  const { usuario, salir } = useSesion();
  const { top, bottom } = useSafeAreaInsets();

  function ir(ruta: Href) {
    alCerrar();
    router.navigate(ruta);
  }

  function confirmarSalida() {
    alCerrar();
    Alert.alert("Cerrar sesión", "¿Quieres salir? Dejarás de recibir avisos en este teléfono.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Salir", style: "destructive", onPress: salir },
    ]);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={alCerrar} statusBarTranslucent>
      <View style={s.fondo}>
        <View style={[s.panel, { paddingBottom: bottom + espacio.m }]} accessibilityViewIsModal>
          <View style={[s.cabecera, { paddingTop: top + espacio.l }]}>
            <Icono nombre="local-shipping" tamano={44} color="#fff" />
            <Text style={s.marca}>TRUCK ON RUTE</Text>
            {usuario && <Text style={s.correo}>{usuario.correo}</Text>}
          </View>
          <View style={{ padding: espacio.s, gap: 2 }}>
            {OPCIONES.map((o) => (
              <Opcion key={o.titulo} {...o} onPress={() => ir(o.ruta)} />
            ))}
            <View style={s.divisor} />
            <Opcion titulo="Cerrar sesión" icono="logout" onPress={confirmarSalida} />
          </View>
        </View>
        <Pressable style={{ flex: 1 }} onPress={alCerrar} accessibilityRole="button" accessibilityLabel="Cerrar menú" />
      </View>
    </Modal>
  );
}

function Opcion({ titulo, icono, onPress }: { titulo: string; icono: NombreIcono; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.opcion, pressed && { backgroundColor: colores.primarioClaro }]}
    >
      <Icono nombre={icono} tamano={26} />
      <Text style={s.textoOpcion}>{titulo}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  fondo: { flex: 1, flexDirection: "row", backgroundColor: "rgba(0,0,0,0.45)" },
  panel: { width: "80%", maxWidth: 340, backgroundColor: colores.tarjeta },
  cabecera: {
    backgroundColor: colores.primario,
    experimental_backgroundImage: degradado,
    padding: espacio.l,
    gap: espacio.s,
  },
  marca: { color: "#fff", fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  correo: { color: "rgba(255,255,255,0.9)", fontSize: texto.chico },
  opcion: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.m,
    paddingHorizontal: espacio.m,
    borderRadius: radio.m,
  },
  textoOpcion: { fontSize: texto.normal, fontWeight: "600", color: colores.texto },
  divisor: { height: 1, backgroundColor: colores.gris, marginVertical: espacio.s },
});
