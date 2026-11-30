import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BannerSinConexion } from "./BannerSinConexion";
import { Tendencia } from "./ilustraciones";
import { ALTO_BOTON, circulos, colores, espacio, radio, sombra, texto, type TonoCirculo } from "./tema";

/** Nombre de un ícono de Material Icons (los mismos de la app de Android). */
export type NombreIcono = ComponentProps<typeof MaterialIcons>["name"];

export function Icono({ nombre, tamano = 24, color = colores.primario }: { nombre: NombreIcono; tamano?: number; color?: string }) {
  return <MaterialIcons name={nombre} size={tamano} color={color} accessible={false} />;
}

export function Pantalla({
  children,
  alRecargar,
  bordes = ["left", "right"],
}: {
  children: ReactNode;
  alRecargar?: () => Promise<void>;
  bordes?: ("top" | "bottom" | "left" | "right")[];
}) {
  return (
    <SafeAreaView style={s.pantalla} edges={bordes}>
      <BannerSinConexion />
      <ScrollView
        contentContainerStyle={s.contenido}
        keyboardShouldPersistTaps="handled"
        refreshControl={alRecargar ? <RefreshControl refreshing={false} onRefresh={alRecargar} colors={[colores.primario]} /> : undefined}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Titulo({ children }: { children: ReactNode }) {
  return (
    <Text style={s.titulo} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** Título de sección en verde, como "Notificaciones" en la app de Android. */
export function Seccion({ children }: { children: ReactNode }) {
  return (
    <Text style={s.seccion} accessibilityRole="header">
      {children}
    </Text>
  );
}

export function Texto({ children, suave, estilo }: { children: ReactNode; suave?: boolean; estilo?: object }) {
  return <Text style={[s.texto, suave && { color: colores.suave }, estilo]}>{children}</Text>;
}

export function Boton({
  titulo,
  icono,
  onPress,
  secundario,
  deshabilitado,
  cargando,
}: {
  titulo: string;
  icono?: NombreIcono;
  onPress: () => void;
  secundario?: boolean;
  deshabilitado?: boolean;
  cargando?: boolean;
}) {
  const color = secundario ? colores.primario : colores.textoPrimario;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: deshabilitado || cargando }}
      disabled={deshabilitado || cargando}
      onPress={onPress}
      style={({ pressed }) => [
        s.boton,
        secundario && s.botonSecundario,
        (pressed || deshabilitado) && { opacity: 0.75 },
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={s.filaBoton}>
          {icono && <Icono nombre={icono} color={color} />}
          <Text style={[s.textoBoton, { color }]}>{titulo}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Campo con ícono a la izquierda; si es contraseña, un botón para mostrarla. */
export function Campo({
  etiqueta,
  error,
  icono,
  secureTextEntry,
  ...props
}: TextInputProps & { etiqueta: string; error?: string; icono?: NombreIcono }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.etiqueta}>{etiqueta}</Text>
      <View style={[s.campo, error && { borderColor: colores.error }]}>
        {icono && <Icono nombre={icono} />}
        <TextInput
          accessibilityLabel={etiqueta}
          placeholderTextColor={colores.suave}
          style={s.entrada}
          secureTextEntry={secureTextEntry && !visible}
          {...props}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => setVisible(!visible)}
            accessibilityRole="button"
            accessibilityLabel={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            hitSlop={12}
          >
            <Icono nombre={visible ? "visibility-off" : "visibility"} color={colores.suave} />
          </Pressable>
        )}
      </View>
      {error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}

export function Tarjeta({
  children,
  onPress,
  tono = "normal",
  etiqueta,
}: {
  children: ReactNode;
  onPress?: () => void;
  tono?: "normal" | "aviso" | "vivo" | "error";
  etiqueta?: string;
}) {
  const fondo = {
    normal: colores.tarjeta,
    aviso: colores.fondoAviso,
    vivo: colores.primarioClaro,
    error: colores.fondoError,
  }[tono];
  const estilo = [s.tarjeta, { backgroundColor: fondo }];
  if (!onPress) return <View style={estilo}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      style={({ pressed }) => [estilo, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  );
}

/** Pastilla de color para estados cortos: "En camino", "Ya pasó"… */
export function Insignia({ texto: t, tono = "gris" }: { texto: string; tono?: "verde" | "ambar" | "gris" | "azul" | "rojo" }) {
  const c = {
    verde: [colores.primarioClaro, colores.primario],
    ambar: [colores.fondoAviso, colores.aviso],
    gris: [colores.gris, colores.suave],
    azul: ["#e3ecfa", colores.camion],
    rojo: [colores.fondoError, colores.error],
  }[tono];
  return (
    <View style={[s.insignia, { backgroundColor: c[0] }]}>
      <Text style={[s.textoInsignia, { color: c[1] }]}>{t}</Text>
    </View>
  );
}

/** Fila con ícono a la izquierda, para datos como horario o camión. */
export function Dato({
  icono,
  titulo,
  valor,
  claro,
  tono = "verde",
}: {
  icono: NombreIcono;
  titulo: string;
  valor: string;
  claro?: boolean;
  tono?: TonoCirculo;
}) {
  const c = circulos[tono];
  return (
    <View style={s.dato}>
      <View style={[s.iconoDato, { backgroundColor: claro ? "rgba(255,255,255,0.16)" : c.fondo }]}>
        <Icono nombre={icono} tamano={24} color={claro ? "#bff5cd" : c.icono} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.tituloDato, claro && { color: "rgba(255,255,255,0.85)" }]}>{titulo}</Text>
        <Text style={[s.texto, claro && { color: "#fff", fontWeight: "600" }]}>{valor}</Text>
      </View>
    </View>
  );
}

/** Círculo de color con un ícono, como los de los indicadores del panel. */
export function IconoCirculo({ icono, tono = "verde", tamano = 56 }: { icono: NombreIcono; tono?: TonoCirculo; tamano?: number }) {
  const c = circulos[tono];
  return (
    <View style={{ width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: c.fondo, alignItems: "center", justifyContent: "center" }}>
      <Icono nombre={icono} tamano={tamano * 0.5} color={c.icono} />
    </View>
  );
}

/** Tarjeta de indicador: círculo de color, número grande, etiqueta y línea de tendencia. */
export function Indicador({
  icono,
  valor,
  etiqueta,
  tono = "verde",
  onPress,
}: {
  icono: NombreIcono;
  valor: string;
  etiqueta: string;
  tono?: TonoCirculo;
  onPress?: () => void;
}) {
  const contenido = (
    <>
      <IconoCirculo icono={icono} tono={tono} tamano={48} />
      <Text style={s.valorIndicador} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <View style={s.pieIndicador}>
        <Text style={s.etiquetaIndicador}>{etiqueta}</Text>
        <Tendencia color={circulos[tono].linea} ancho={40} />
      </View>
    </>
  );
  if (!onPress) {
    return (
      <View style={s.indicador} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
        {contenido}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${etiqueta}: ${valor}`}
      style={({ pressed }) => [s.indicador, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
    >
      {contenido}
    </Pressable>
  );
}

/** Raya verde corta bajo los títulos ("¡Bienvenido!", "Iniciar sesión"). */
export function Subrayado({ ancho = 96 }: { ancho?: number }) {
  return (
    <View style={{ flexDirection: "row", width: ancho, height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: "#cfe9d8" }}>
      <View style={{ width: "55%", backgroundColor: colores.primarioVivo }} />
    </View>
  );
}

export function MensajeError({ children }: { children: ReactNode }) {
  return (
    <View style={s.cajaError} accessibilityLiveRegion="polite">
      <Icono nombre="error-outline" color={colores.error} />
      <Text style={[s.error, { fontSize: texto.normal, flex: 1 }]}>{children}</Text>
    </View>
  );
}

export function MensajeExito({ children }: { children: ReactNode }) {
  return (
    <View style={s.cajaExito} accessibilityLiveRegion="polite">
      <Icono nombre="check-circle" />
      <Text style={s.textoExito}>{children}</Text>
    </View>
  );
}

export function Cargando() {
  return (
    <View style={{ padding: espacio.xl }}>
      <ActivityIndicator size="large" color={colores.primario} accessibilityLabel="Cargando" />
    </View>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.m, gap: espacio.m, paddingBottom: espacio.xl },
  titulo: { fontSize: texto.titulo, fontWeight: "800", color: colores.texto },
  seccion: { fontSize: texto.subtitulo, fontWeight: "800", color: colores.texto, marginTop: espacio.s },
  texto: { fontSize: texto.normal, color: colores.texto, lineHeight: texto.normal * 1.4 },
  boton: {
    minHeight: ALTO_BOTON,
    borderRadius: radio.m,
    backgroundColor: colores.primario,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: espacio.m,
  },
  botonSecundario: { backgroundColor: colores.tarjeta, borderWidth: 1.5, borderColor: colores.borde },
  filaBoton: { flexDirection: "row", alignItems: "center", gap: espacio.s },
  textoBoton: { fontSize: texto.normal, fontWeight: "700" },
  etiqueta: { fontSize: texto.chico, fontWeight: "700", color: colores.texto },
  campo: {
    minHeight: ALTO_BOTON,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
    borderRadius: radio.m,
    paddingHorizontal: espacio.m,
    backgroundColor: colores.campo,
  },
  entrada: { flex: 1, minHeight: ALTO_BOTON, fontSize: texto.normal, color: colores.texto },
  error: { color: colores.error, fontSize: texto.chico, fontWeight: "600" },
  cajaError: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: colores.fondoError,
    borderRadius: radio.m,
    padding: espacio.m,
  },
  cajaExito: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: colores.primarioClaro,
    borderRadius: radio.m,
    padding: espacio.m,
  },
  textoExito: { flex: 1, color: colores.primario, fontWeight: "700", fontSize: texto.normal },
  tarjeta: { borderRadius: radio.l, padding: espacio.m + 4, gap: espacio.s, borderWidth: 1, borderColor: "#edf3ef", ...sombra },
  indicador: {
    flex: 1,
    backgroundColor: colores.tarjeta,
    borderRadius: radio.l,
    padding: espacio.m,
    gap: espacio.xs,
    borderWidth: 1,
    borderColor: "#edf3ef",
    ...sombra,
  },
  valorIndicador: { fontSize: 30, fontWeight: "800", color: colores.texto, marginTop: espacio.xs },
  pieIndicador: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: espacio.xs },
  etiquetaIndicador: { flex: 1, fontSize: texto.chico, fontWeight: "600", color: "#2f3d35", lineHeight: 20 },
  insignia: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  textoInsignia: { fontSize: texto.chico, fontWeight: "700" },
  dato: { flexDirection: "row", gap: espacio.m, alignItems: "center", paddingVertical: espacio.xs },
  iconoDato: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colores.primarioClaro,
    alignItems: "center",
    justifyContent: "center",
  },
  tituloDato: { fontSize: texto.chico, color: colores.suave, fontWeight: "600" },
});
