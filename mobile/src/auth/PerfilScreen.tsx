import { router } from "expo-router";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "../comun/api";
import { mensajeDeError } from "../comun/errores";
import { ALTO_BOTON, colores, degradado, espacio, radio, sombra, texto } from "../comun/tema";
import type { Colonia, Perfil } from "../comun/types";
import { Boton, Cargando, Dato, Icono, MensajeError, MensajeExito, Pantalla, Seccion, type NombreIcono } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { useSesion } from "./AuthContext";

/**
 * Perfil con el diseño de la app de Android (foto grande, tarjeta verde, "Editar perfil").
 * Solo pide lo mínimo (Principio V): nombre y teléfono opcionales; la zona es la colonia,
 * no una dirección. Se guarda en el servidor, no solo en el teléfono.
 */
export function PerfilScreen() {
  const { usuario, preferencias, salir, recargarSesion } = useSesion();
  const { datos: perfil, cargando, error: errorCarga } = usePeticion<Perfil>("/perfil");
  const { datos: colonias } = usePeticion<Colonia[]>("/colonias");
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<string | null>(null);

  // Lo último que confirmó el servidor; el formulario se edita aparte para poder cancelar.
  const [actual, setActual] = useState<Perfil | null>(null);
  const lleno = useRef(false);
  useEffect(() => {
    if (perfil && !lleno.current) {
      lleno.current = true;
      setActual(perfil);
      setNombre(perfil.nombre ?? "");
      setTelefono(perfil.telefono ?? "");
    }
  }, [perfil]);

  const colonia = colonias?.find((c) => c.id === preferencias?.coloniaId)?.nombre;
  const nombreVisible = actual?.nombre ?? "";

  async function guardar() {
    setError(null);
    setGuardado(null);
    setGuardando(true);
    try {
      const nuevo = await api<Perfil>("/perfil", { metodo: "PUT", datos: { nombre, telefono } });
      setActual(nuevo);
      recargarSesion(); // el saludo de Inicio usa el nombre nuevo
      setNombre(nuevo.nombre ?? "");
      setTelefono(nuevo.telefono ?? "");
      setEditando(false);
      setGuardado("Tus datos se guardaron.");
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  function cancelar() {
    setNombre(actual?.nombre ?? "");
    setTelefono(actual?.telefono ?? "");
    setError(null);
    setEditando(false);
  }

  function confirmarSalida() {
    Alert.alert("Cerrar sesión", "¿Quieres salir? Dejarás de recibir avisos en este teléfono.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Salir", style: "destructive", onPress: salir },
    ]);
  }

  return (
    <Pantalla>
      <View style={s.cabecera}>
        <View style={s.avatar} accessible accessibilityLabel="Foto de perfil">
          {nombreVisible ? (
            <Text style={s.inicial}>{iniciales(nombreVisible)}</Text>
          ) : (
            <Icono nombre="person" tamano={72} color={colores.apagado} />
          )}
        </View>
        <Text style={s.nombre} accessibilityRole="header">
          {nombreVisible || "Vecino"}
        </Text>
        <Text style={s.correo}>{usuario?.correo}</Text>
      </View>

      {guardado && !editando && <MensajeExito>{guardado}</MensajeExito>}
      {cargando && !perfil && <Cargando />}
      {errorCarga && !perfil && <MensajeError>{errorCarga}</MensajeError>}

      <View style={s.tarjetaVerde}>
        <Text style={s.tituloVerde}>{editando ? "Editando información" : "Información personal"}</Text>
        {editando ? (
          <>
            <CampoClaro etiqueta="Nombre" icono="person" valor={nombre} alCambiar={setNombre} autoCapitalize="words" maxLength={100} />
            <CampoClaro
              etiqueta="Teléfono (opcional)"
              icono="phone"
              valor={telefono}
              alCambiar={setTelefono}
              keyboardType="phone-pad"
              maxLength={18}
            />
            {error && <MensajeError>{error}</MensajeError>}
          </>
        ) : (
          <>
            <Dato claro icono="phone" titulo="Teléfono" valor={actual?.telefono || "Sin teléfono"} />
            <Dato claro icono="email" titulo="Correo" valor={usuario?.correo ?? ""} />
            <Dato claro icono="badge" titulo="Tipo de cuenta" valor={usuario?.rol === "admin" ? "Administrador" : "Ciudadano"} />
          </>
        )}
        <View style={s.botones}>
          {editando && (
            <BotonClaro titulo="Cancelar" icono="close" onPress={cancelar} secundario />
          )}
          <BotonClaro
            titulo={editando ? "Guardar" : "Editar perfil"}
            icono={editando ? "check" : "edit"}
            onPress={editando ? guardar : () => { setGuardado(null); setEditando(true); }}
            cargando={guardando}
            deshabilitado={!perfil}
          />
        </View>
      </View>

      <Seccion>Mi colonia</Seccion>
      <Pressable
        onPress={() => router.navigate("/ajustes")}
        accessibilityRole="button"
        accessibilityLabel="Cambiar mi colonia y avisos"
        style={({ pressed }) => [s.tarjeta, pressed && { opacity: 0.85 }]}
      >
        <Dato tono="ambar" icono="location-on" titulo="Colonia" valor={colonia ?? "Aún no eliges tu colonia"} />
        <Dato
          icono={preferencias?.notificaciones ? "notifications-active" : "notifications-off"}
          titulo="Avisos"
          valor={preferencias?.notificaciones ? "Activados" : "Desactivados"}
        />
        <Text style={s.enlace}>Cambiar colonia y avisos  ›</Text>
      </Pressable>

      <Seccion>Mi cuenta</Seccion>
      <Boton titulo="Ayuda" icono="help-outline" secundario onPress={() => router.push("/ayuda")} />
      <Boton titulo="Aviso de privacidad" icono="privacy-tip" secundario onPress={() => router.push("/privacidad")} />
      <Boton titulo="Cerrar sesión" icono="logout" secundario onPress={confirmarSalida} />
    </Pantalla>
  );
}

function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

/** Campo blanco sobre la tarjeta verde. */
function CampoClaro({
  etiqueta,
  icono,
  valor,
  alCambiar,
  ...props
}: {
  etiqueta: string;
  icono: NombreIcono;
  valor: string;
  alCambiar: (t: string) => void;
} & Omit<ComponentProps<typeof TextInput>, "value" | "onChangeText">) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.etiquetaClara}>{etiqueta}</Text>
      <View style={s.campoClaro}>
        <Icono nombre={icono} />
        <TextInput
          value={valor}
          onChangeText={alCambiar}
          accessibilityLabel={etiqueta}
          placeholderTextColor={colores.suave}
          style={s.entrada}
          {...props}
        />
      </View>
    </View>
  );
}

/** Botón blanco con texto verde, como "Editar perfil" en la app de Android. */
function BotonClaro({
  titulo,
  icono,
  onPress,
  secundario,
  cargando,
  deshabilitado,
}: {
  titulo: string;
  icono: NombreIcono;
  onPress: () => void;
  secundario?: boolean;
  cargando?: boolean;
  deshabilitado?: boolean;
}) {
  const color = secundario ? "#fff" : colores.primario;
  return (
    <Pressable
      onPress={onPress}
      disabled={cargando || deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: cargando || deshabilitado, busy: cargando }}
      style={({ pressed }) => [s.botonClaro, secundario && s.botonClaroSecundario, (pressed || deshabilitado) && { opacity: 0.8 }]}
    >
      <Icono nombre={cargando ? "hourglass-empty" : icono} color={color} />
      <Text style={[s.textoBotonClaro, { color }]}>{cargando ? "Guardando…" : titulo}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  cabecera: { alignItems: "center", gap: espacio.xs, paddingTop: espacio.s },
  avatar: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 4,
    borderColor: colores.primario,
    backgroundColor: colores.tarjeta,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: espacio.s,
    ...sombra,
  },
  inicial: { fontSize: 44, fontWeight: "900", color: colores.primario },
  nombre: { fontSize: texto.titulo, fontWeight: "800", color: colores.primario, textAlign: "center" },
  correo: { fontSize: texto.chico, color: colores.suave },
  tarjetaVerde: {
    backgroundColor: colores.primario,
    experimental_backgroundImage: degradado,
    borderRadius: radio.l,
    padding: espacio.l,
    gap: espacio.s,
    ...sombra,
  },
  tituloVerde: { color: "#fff", fontSize: texto.subtitulo, fontWeight: "800", marginBottom: espacio.xs },
  etiquetaClara: { color: "#fff", fontSize: texto.chico, fontWeight: "700" },
  campoClaro: {
    minHeight: ALTO_BOTON,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: "#fff",
    borderRadius: radio.m,
    paddingHorizontal: espacio.m,
  },
  entrada: { flex: 1, minHeight: ALTO_BOTON, fontSize: texto.normal, color: colores.texto },
  botones: { flexDirection: "row", gap: espacio.s, marginTop: espacio.m },
  botonClaro: {
    flex: 1,
    minHeight: ALTO_BOTON,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: espacio.s,
    backgroundColor: "#fff",
    borderRadius: radio.m,
  },
  botonClaroSecundario: { backgroundColor: "transparent", borderWidth: 2, borderColor: "#fff" },
  textoBotonClaro: { fontSize: texto.normal, fontWeight: "800" },
  tarjeta: { backgroundColor: colores.tarjeta, borderRadius: radio.l, padding: espacio.m + 4, gap: espacio.s, ...sombra },
  enlace: { fontSize: texto.normal, fontWeight: "700", color: colores.primario, marginTop: espacio.xs },
});
