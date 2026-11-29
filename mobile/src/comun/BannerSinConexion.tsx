import { StyleSheet, Text, View } from "react-native";
import { colores, espacio, texto } from "./tema";
import { useConexion } from "./useConexion";

export function BannerSinConexion() {
  const conectado = useConexion();
  if (conectado) return null;
  return (
    <View style={s.banner} accessibilityRole="alert">
      <Text style={s.texto}>Sin internet. Mostramos la última información guardada.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  banner: { backgroundColor: colores.fondoAviso, padding: espacio.s, borderBottomWidth: 1, borderColor: colores.aviso },
  texto: { color: colores.aviso, fontSize: texto.chico, fontWeight: "600", textAlign: "center" },
});
