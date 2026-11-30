import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { colores, espacio } from "../comun/tema";
import { Dato, Icono, Pantalla, Seccion, Tarjeta, Texto, type NombreIcono } from "../comun/ui";

// Contacto de soporte del piloto. Solo se muestra si está configurado (mobile/.env.local),
// para no enseñar datos de contacto inventados.
const CORREO = process.env.EXPO_PUBLIC_SOPORTE_CORREO;
const TELEFONO = process.env.EXPO_PUBLIC_SOPORTE_TELEFONO;

const PREGUNTAS: { icono: NombreIcono; pregunta: string; respuesta: string }[] = [
  {
    icono: "local-shipping",
    pregunta: "¿Cómo sé cuándo llega el camión?",
    respuesta: "En Inicio verás cuántos minutos faltan para que llegue a tu colonia. Toca \"Ver mapa\" para verlo en tiempo real.",
  },
  {
    icono: "notifications-active",
    pregunta: "¿Cómo recibo un aviso?",
    respuesta: "En \"Mi colonia\" elige dónde vives y activa los avisos. Te avisamos una sola vez por recorrido, unos minutos antes de que llegue.",
  },
  {
    icono: "update",
    pregunta: "¿Qué significa \"Ubicación no actualizada\"?",
    respuesta: "El camión dejó de enviar su ubicación (por falta de señal) o tu teléfono no tiene internet. Te mostramos la hora de la última ubicación que recibimos.",
  },
  {
    icono: "search",
    pregunta: "¿Puedo ver otra colonia?",
    respuesta: "Sí. En Inicio escribe el nombre de la colonia en el buscador para ver cuándo pasa el camión por ahí.",
  },
];

export function AyudaScreen() {
  return (
    <Pantalla>
      <Seccion>Preguntas frecuentes</Seccion>
      {PREGUNTAS.map((p) => (
        <Tarjeta key={p.pregunta}>
          <View style={s.fila}>
            <Icono nombre={p.icono} tamano={28} />
            <Text style={s.pregunta}>{p.pregunta}</Text>
          </View>
          <Texto>{p.respuesta}</Texto>
        </Tarjeta>
      ))}

      {(CORREO || TELEFONO) && (
        <>
          <Seccion>Reportar una falla</Seccion>
          <Tarjeta>
            {CORREO && (
              <Pressable onPress={() => Linking.openURL(`mailto:${CORREO}`)} accessibilityRole="link">
                <Dato tono="morado" icono="email" titulo="Correo" valor={CORREO} />
              </Pressable>
            )}
            {TELEFONO && (
              <Pressable onPress={() => Linking.openURL(`tel:${TELEFONO}`)} accessibilityRole="link">
                <Dato tono="azul" icono="phone" titulo="Teléfono" valor={TELEFONO} />
              </Pressable>
            )}
          </Tarjeta>
        </>
      )}
    </Pantalla>
  );
}

const s = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: espacio.m },
  pregunta: { flex: 1, fontSize: 19, fontWeight: "800", color: colores.texto },
});
