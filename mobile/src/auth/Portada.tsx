import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camion, EscenaCarretera } from "../comun/ilustraciones";
import { colores, degradado, espacio, radio, texto } from "../comun/tema";
import { Icono, type NombreIcono } from "../comun/ui";

const VENTAJAS: [NombreIcono, string][] = [
  ["location-on", "Rutas y horarios de tu colonia"],
  ["schedule", "El camión en el mapa en tiempo real"],
  ["notifications-active", "Te avisamos antes de que llegue"],
];

/**
 * Portada verde de las pantallas de acceso, como el panel izquierdo del login de
 * administración. Ocupa todo el ancho, incluida la barra de estado.
 */
export function Portada({ ventajas = true }: { ventajas?: boolean }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[s.portada, { paddingTop: top + espacio.l }]}>
      <View style={s.logo} accessible={false}>
        <Camion ancho={64} />
      </View>
      <Text style={s.marca} accessibilityRole="header">
        Truck on Route
      </Text>
      <Text style={s.lema}>Recolección de basura de Huauchinango, en tu teléfono.</Text>
      {ventajas && (
        <View style={s.lista}>
          {VENTAJAS.map(([icono, t]) => (
            <View key={t} style={s.ventaja}>
              <View style={s.burbuja}>
                <Icono nombre={icono} tamano={22} color="#bff5cd" />
              </View>
              <Text style={s.textoVentaja}>{t}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={s.escena}>
        <EscenaCarretera alto={ventajas ? 130 : 110} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  portada: {
    marginHorizontal: -espacio.m,
    marginTop: -espacio.m,
    backgroundColor: colores.primarioOscuro,
    experimental_backgroundImage: degradado,
    paddingHorizontal: espacio.l,
    gap: espacio.s,
    borderBottomLeftRadius: radio.xl + 8,
    borderBottomRightRadius: radio.xl + 8,
    overflow: "hidden",
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: espacio.xs,
  },
  marca: { color: "#fff", fontSize: 32, fontWeight: "800", letterSpacing: -0.5 },
  lema: { color: "rgba(255,255,255,0.92)", fontSize: texto.normal - 1, lineHeight: 24, maxWidth: 320 },
  lista: { gap: espacio.s + 4, marginTop: espacio.s },
  ventaja: { flexDirection: "row", alignItems: "center", gap: espacio.s + 4 },
  burbuja: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  textoVentaja: { color: "#fff", fontSize: texto.chico, flex: 1, lineHeight: 21 },
  escena: { marginHorizontal: -espacio.l, marginTop: espacio.s },
});
