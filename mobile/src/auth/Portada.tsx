import { StyleSheet, Text, View } from "react-native";
import { colores, espacio, texto } from "../comun/tema";
import { Icono } from "../comun/ui";

/** Logo y marca de las pantallas de acceso, como en la app de Android. */
export function Portada({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  return (
    <View style={s.portada}>
      <View style={s.logo}>
        <Icono nombre="local-shipping" tamano={56} color="#fff" />
      </View>
      <Text style={s.marca} accessibilityLabel="Truck on Rute">
        TRUCK{"\n"}ON RUTE
      </Text>
      <Text style={s.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      {subtitulo && <Text style={s.subtitulo}>{subtitulo}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  portada: { alignItems: "center", gap: espacio.s, paddingTop: espacio.l, paddingBottom: espacio.s },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colores.primario,
    alignItems: "center",
    justifyContent: "center",
  },
  marca: { color: colores.primario, fontSize: 30, fontWeight: "900", textAlign: "center", lineHeight: 34, letterSpacing: 1 },
  titulo: { color: colores.texto, fontSize: texto.titulo, fontWeight: "800", textAlign: "center", marginTop: espacio.s },
  subtitulo: { color: colores.suave, fontSize: texto.normal, textAlign: "center", lineHeight: 25 },
});
