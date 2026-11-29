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
import { ALTO_BOTON, colores, espacio, radio, sombra, texto } from "./tema";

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
export function Dato({ icono, titulo, valor, claro }: { icono: NombreIcono; titulo: string; valor: string; claro?: boolean }) {
  return (
    <View style={s.dato}>
      <View style={[s.iconoDato, claro && { backgroundColor: "rgba(255,255,255,0.18)" }]}>
        <Icono nombre={icono} tamano={24} color={claro ? "#fff" : colores.primario} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.tituloDato, claro && { color: "rgba(255,255,255,0.85)" }]}>{titulo}</Text>
        <Text style={[s.texto, claro && { color: "#fff", fontWeight: "600" }]}>{valor}</Text>
      </View>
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
  seccion: { fontSize: texto.subtitulo, fontWeight: "800", color: colores.primario, marginTop: espacio.s },
  texto: { fontSize: texto.normal, color: colores.texto, lineHeight: texto.normal * 1.4 },
  boton: {
    minHeight: ALTO_BOTON,
    borderRadius: radio.m,
    backgroundColor: colores.primario,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: espacio.m,
  },
  botonSecundario: { backgroundColor: colores.tarjeta, borderWidth: 2, borderColor: colores.primario },
  filaBoton: { flexDirection: "row", alignItems: "center", gap: espacio.s },
  textoBoton: { fontSize: texto.normal, fontWeight: "700" },
  etiqueta: { fontSize: texto.chico, fontWeight: "700", color: colores.texto },
  campo: {
    minHeight: ALTO_BOTON,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    borderWidth: 1.5,
    borderColor: "transparent",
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
  tarjeta: { borderRadius: radio.l, padding: espacio.m + 4, gap: espacio.s, ...sombra },
  insignia: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  textoInsignia: { fontSize: texto.chico, fontWeight: "700" },
  dato: { flexDirection: "row", gap: espacio.m, alignItems: "center", paddingVertical: espacio.xs },
  iconoDato: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colores.primarioClaro,
    alignItems: "center",
    justifyContent: "center",
  },
  tituloDato: { fontSize: texto.chico, color: colores.suave, fontWeight: "600" },
});
