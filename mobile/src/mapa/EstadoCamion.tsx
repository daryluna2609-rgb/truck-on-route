import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { CamionDescansando } from "../comun/ilustraciones";
import { colores, espacio, radio, sombra, texto } from "../comun/tema";
import { horarioDe, type EnVivo } from "../comun/types";
import { Icono } from "../comun/ui";
import { useAhora } from "../comun/useAhora";
import { useConexion } from "../comun/useConexion";
import { proximoPaso } from "../rutas/horario";
import { avanceRuta } from "./avance";
import { estadoUbicacion, textoEstado } from "./frescura";

type Tono = "vivo" | "aviso" | "apagado";
const COLOR: Record<Tono, string> = { vivo: colores.primario, aviso: colores.aviso, apagado: colores.suave };

/**
 * Lo más importante de la app en una tarjeta, como la del camión de la app de Android:
 * ¿viene el camión, por dónde va y cuánto falta para mi colonia?
 */
export function EstadoCamion({
  ruta,
  enVivo,
  coloniaId,
  onPress,
}: {
  ruta: { dias: number[]; horaInicio: string; nombre?: string; colonias: { id: string; nombre: string }[] };
  enVivo: EnVivo | null;
  coloniaId: string | null | undefined;
  onPress?: () => void;
}) {
  const ahora = useAhora();
  const conectado = useConexion();
  const activo = !!enVivo?.activo;
  const etas = enVivo?.activo ? enVivo.etas : undefined;
  const avance = avanceRuta(ruta.colonias, etas, coloniaId);
  const estado = enVivo?.activo
    ? estadoUbicacion(enVivo.ubicacion ? new Date(enVivo.ubicacion.registrada) : null, ahora, conectado)
    : null;
  const vigente = estado?.tipo === "actualizada";
  const eta = coloniaId ? etas?.[coloniaId] : undefined;

  let tono: Tono;
  let titulo: string;
  let principal: string;
  let detalle: string | null;
  if (!enVivo?.activo) {
    const proximo = proximoPaso(horarioDe(ruta), ahora);
    tono = "apagado";
    titulo = "Sin recorrido ahora";
    principal = proximo ? `Próxima recolección: ${proximo}` : "Esta ruta no tiene días asignados";
    detalle = proximo ? "Hora aproximada de inicio del recorrido." : null;
  } else if (!vigente) {
    // Principio II: sin ubicación reciente no damos tiempo estimado ni movemos el camión.
    tono = "aviso";
    titulo = "Ubicación no actualizada";
    principal = "No sabemos dónde está el camión ahora";
    detalle = "No mostramos un tiempo estimado hasta recibir una ubicación nueva.";
  } else if (eta?.passed) {
    tono = "apagado";
    titulo = "Ya pasó";
    principal = "El camión ya pasó por tu colonia";
    detalle = avance.proxima ? `Ahora va hacia ${avance.proxima.nombre}.` : "Está terminando su recorrido.";
  } else {
    tono = "vivo";
    titulo = "En camino";
    principal = !eta
      ? `${enVivo.camion.nombre} está en recorrido`
      : eta.minutes <= 1
        ? "¡El camión está llegando!"
        : `El camión llega en ${eta.minutes} min`;
    detalle = avance.proxima ? `Próxima parada: ${avance.proxima.nombre}` : null;
  }

  const lineaEstado = estado ? textoEstado(estado) : "Ubicación sin camión activo";

  return (
    <View style={s.tarjeta}>
      <View style={[s.insignia, { backgroundColor: tono === "vivo" ? colores.primarioClaro : tono === "aviso" ? colores.fondoAviso : colores.gris }]}>
        <Text style={[s.titulo, { color: COLOR[tono] }]}>{titulo}</Text>
      </View>

      {activo ? (
        <Barra avance={avance} tono={tono} animar={vigente} onPress={onPress} />
      ) : (
        <CamionDescansando tamano={128} />
      )}

      <Text style={s.principal} accessibilityRole="header">
        {principal}
      </Text>
      {detalle && <Text style={s.detalle}>{detalle}</Text>}

      <View style={s.filaEstado}>
        <View style={[s.punto, { backgroundColor: tono === "vivo" ? colores.primarioVivo : tono === "aviso" ? "#f9a825" : colores.apagado }]} />
        <Text style={s.textoEstado}>{lineaEstado}</Text>
      </View>
      {!activo && onPress && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel="Ver la ruta en el mapa"
          style={({ pressed }) => [s.pildora, pressed && { opacity: 0.85 }]}
        >
          <Icono nombre="map" tamano={20} color={colores.primario} />
          <Text style={s.textoPildora}>Ver ruta en el mapa</Text>
          <Icono nombre="arrow-forward" tamano={18} color={colores.primario} />
        </Pressable>
      )}
    </View>
  );
}

/** Barra del recorrido: inicio → camión → tu colonia (pin) → fin. */
function Barra({
  avance,
  tono,
  animar,
  onPress,
}: {
  avance: ReturnType<typeof avanceRuta>;
  tono: Tono;
  animar: boolean;
  onPress?: () => void;
}) {
  const rebote = useRebote(animar);
  const colorCamion = tono === "vivo" ? colores.primario : colores.apagado;
  return (
    <View style={s.barra}>
      <View style={s.pista}>
        <View style={s.linea} />
        <View style={[s.lineaRecorrida, { width: `${avance.camion * 100}%`, backgroundColor: colorCamion }]} />
        {avance.miColonia !== null && (
          <View style={[s.marca, { left: `${avance.miColonia * 100}%` }]} accessibilityLabel="Tu colonia">
            <Icono nombre="location-on" tamano={36} color={colores.naranja} />
          </View>
        )}
        <Animated.View
          style={[s.marca, s.camion, { left: `${avance.camion * 100}%`, transform: [{ translateY: rebote }] }]}
          accessibilityLabel="Camión"
        >
          <Icono nombre="local-shipping" tamano={44} color={colorCamion} />
        </Animated.View>
      </View>
      {onPress && (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel="Ver el camión en el mapa"
          style={({ pressed }) => [s.verMapa, pressed && { opacity: 0.85 }]}
        >
          <Icono nombre="open-in-full" tamano={20} color="#fff" />
          <Text style={s.textoVerMapa}>Ver mapa</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Pequeño rebote del camión mientras viene en camino; se apaga con "reducir movimiento". */
function useRebote(activo: boolean) {
  const valor = useRef(new Animated.Value(0)).current;
  const [reducir, setReducir] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReducir);
  }, []);
  useEffect(() => {
    if (!activo || reducir) {
      valor.setValue(0);
      return;
    }
    const ciclo = Animated.loop(
      Animated.sequence([
        Animated.timing(valor, { toValue: -4, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(valor, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    ciclo.start();
    return () => ciclo.stop();
  }, [activo, reducir, valor]);
  return valor;
}

const s = StyleSheet.create({
  pildora: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: espacio.s,
    paddingHorizontal: espacio.m + 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colores.borde,
  },
  textoPildora: { color: colores.primario, fontSize: texto.chico, fontWeight: "700" },
  tarjeta: {
    backgroundColor: colores.tarjeta,
    borderWidth: 1,
    borderColor: "#edf3ef",
    borderRadius: radio.l,
    padding: espacio.m + 4,
    gap: espacio.s,
    alignItems: "center",
    ...sombra,
  },
  insignia: { borderRadius: 999, paddingHorizontal: espacio.m, paddingVertical: 6 },
  titulo: { fontSize: texto.normal, fontWeight: "800" },
  barra: {
    alignSelf: "stretch",
    height: 128,
    backgroundColor: colores.gris,
    borderRadius: radio.l,
    marginVertical: espacio.s,
    paddingHorizontal: 34,
  },
  pista: { flex: 1, marginBottom: 30, justifyContent: "center" },
  linea: { height: 8, borderRadius: 4, backgroundColor: "#cfe0d5" },
  lineaRecorrida: { position: "absolute", height: 8, borderRadius: 4 },
  marca: { position: "absolute", width: 44, marginLeft: -22, alignItems: "center", bottom: "50%", marginBottom: -2 },
  camion: { marginBottom: -12 },
  verMapa: {
    position: "absolute",
    right: espacio.s,
    bottom: espacio.s,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colores.primario,
    borderRadius: 999,
    paddingHorizontal: espacio.m,
  },
  textoVerMapa: { color: "#fff", fontSize: texto.chico, fontWeight: "700" },
  principal: { fontSize: texto.subtitulo + 1, fontWeight: "800", color: colores.texto, textAlign: "center" },
  detalle: { fontSize: texto.normal, color: colores.suave, textAlign: "center" },
  filaEstado: { flexDirection: "row", alignItems: "center", gap: espacio.s, marginTop: espacio.xs },
  punto: { width: 12, height: 12, borderRadius: 6 },
  textoEstado: { fontSize: texto.chico, color: colores.texto, flexShrink: 1 },
});
