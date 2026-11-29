import { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { mensajeDeError } from "../comun/errores";
import { ALTO_BOTON, colores, espacio, radio, texto } from "../comun/tema";
import type { Colonia } from "../comun/types";
import { Cargando, Icono, MensajeError, Pantalla, Seccion, Tarjeta, Texto, Titulo } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { activarAvisos } from "./avisos";

export function AjustesScreen() {
  const { preferencias, guardarPreferencias } = useSesion();
  const { datos: colonias, cargando, error: errorCarga } = usePeticion<Colonia[]>("/colonias");
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<string | null>(null);

  async function guardar(cambios: Parameters<typeof guardarPreferencias>[0], mensaje: string) {
    setError(null);
    setGuardado(null);
    try {
      await guardarPreferencias(cambios);
      setGuardado(mensaje);
    } catch (err) {
      setError(mensajeDeError(err));
    }
  }

  async function alternarAvisos(activar: boolean) {
    setAviso(null);
    // El permiso se pide solo aquí, cuando se necesita; la app sigue funcionando si se niega.
    if (activar && !(await activarAvisos())) {
      setAviso("No diste permiso de notificaciones. Puedes activarlo en los ajustes del teléfono; mientras tanto puedes consultar el mapa.");
      return;
    }
    await guardar({ notificaciones: activar }, activar ? "Avisos activados ✅" : "Avisos desactivados");
  }

  async function elegirColonia(c: Colonia) {
    await guardar({ coloniaId: c.id }, `Listo: tu colonia es ${c.nombre} ✅`);
    if (preferencias?.notificaciones !== false) await activarAvisos();
  }

  return (
    <Pantalla>
      <Titulo>Mi colonia y avisos</Titulo>
      {error && <MensajeError>{error}</MensajeError>}
      {guardado && <Text style={s.guardado} accessibilityLiveRegion="polite">{guardado}</Text>}

      <Tarjeta tono={preferencias?.notificaciones ? "vivo" : "normal"}>
        <View style={s.filaSwitch}>
          <Icono nombre={preferencias?.notificaciones ? "notifications-active" : "notifications-off"} tamano={32} />
          <Texto estilo={{ fontWeight: "800", flex: 1 }}>Avisarme cuando el camión esté cerca</Texto>
          <Switch
            accessibilityLabel="Avisarme cuando el camión esté cerca"
            value={preferencias?.notificaciones ?? false}
            onValueChange={alternarAvisos}
            trackColor={{ true: colores.primario, false: colores.borde }}
            thumbColor="#ffffff"
          />
        </View>
        <Texto suave>Te avisamos una sola vez por recorrido, unos 5 minutos antes de que llegue a tu colonia.</Texto>
        {aviso && <Texto estilo={{ color: colores.aviso, fontWeight: "600" }}>{aviso}</Texto>}
      </Tarjeta>

      <Seccion>¿En qué colonia vives?</Seccion>
      {cargando && !colonias && <Cargando />}
      {errorCarga && !colonias && <MensajeError>{errorCarga}</MensajeError>}
      <View style={{ gap: espacio.s }} accessibilityRole="radiogroup">
        {colonias?.map((c) => {
          const elegida = preferencias?.coloniaId === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegida }}
              onPress={() => elegirColonia(c)}
              style={({ pressed }) => [s.opcion, elegida && s.opcionElegida, pressed && { opacity: 0.8 }]}
            >
              <View style={[s.radio, elegida && s.radioElegido]}>{elegida && <View style={s.punto} />}</View>
              <Texto estilo={elegida ? { fontWeight: "800" } : undefined}>{c.nombre}</Texto>
            </Pressable>
          );
        })}
      </View>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  filaSwitch: { flexDirection: "row", alignItems: "center", gap: espacio.m, minHeight: ALTO_BOTON },
  guardado: {
    backgroundColor: colores.primarioClaro,
    color: colores.primario,
    fontWeight: "700",
    fontSize: texto.normal,
    padding: espacio.m,
    borderRadius: radio.m,
  },
  opcion: {
    minHeight: ALTO_BOTON,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.m,
    paddingHorizontal: espacio.m,
    borderRadius: radio.m,
    borderWidth: 2,
    borderColor: colores.borde,
    backgroundColor: colores.tarjeta,
  },
  opcionElegida: { borderColor: colores.primario, backgroundColor: colores.primarioClaro },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colores.suave,
    alignItems: "center",
    justifyContent: "center",
  },
  radioElegido: { borderColor: colores.primario },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: colores.primario },
});
