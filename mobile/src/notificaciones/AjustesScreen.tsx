import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { mensajeDeError } from "../comun/errores";
import { SelectorColonia } from "../comun/SelectorColonia";
import { ALTO_BOTON, colores, espacio } from "../comun/tema";
import type { Colonia } from "../comun/types";
import { Cargando, Icono, MensajeError, MensajeExito, Pantalla, Seccion, Tarjeta, Texto } from "../comun/ui";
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
    await guardar({ notificaciones: activar }, activar ? "Avisos activados." : "Avisos desactivados.");
  }

  async function elegirColonia(c: Colonia) {
    if (c.id === preferencias?.coloniaId) return;
    await guardar({ coloniaId: c.id }, `Listo: tu colonia es ${c.nombre}.`);
    // Igual que antes: con los avisos encendidos, registra este teléfono (pide permiso si falta).
    if (preferencias?.notificaciones !== false) await activarAvisos();
  }

  const activos = preferencias?.notificaciones ?? false;

  return (
    <Pantalla>
      {error && <MensajeError>{error}</MensajeError>}
      {guardado && <MensajeExito>{guardado}</MensajeExito>}

      <Tarjeta tono={activos ? "vivo" : "normal"}>
        <View style={s.filaSwitch}>
          <Icono nombre={activos ? "notifications-active" : "notifications-off"} tamano={32} color={activos ? colores.primario : colores.suave} />
          <Texto estilo={{ fontWeight: "800", flex: 1 }}>Avisarme cuando el camión esté cerca</Texto>
          <Switch
            accessibilityLabel="Avisarme cuando el camión esté cerca"
            value={activos}
            onValueChange={alternarAvisos}
            trackColor={{ true: colores.primario, false: colores.borde }}
            thumbColor="#ffffff"
          />
        </View>
        <Texto suave>Te avisamos una sola vez por recorrido, unos 5 minutos antes de que llegue a tu colonia.</Texto>
        {aviso && <Texto estilo={{ color: colores.aviso, fontWeight: "600" }}>{aviso}</Texto>}
      </Tarjeta>

      <Seccion>¿En qué colonia vives?</Seccion>
      <Texto suave>Usamos tu colonia para calcular cuándo llega el camión. No usamos la ubicación de tu teléfono.</Texto>
      {cargando && !colonias && <Cargando />}
      {errorCarga && !colonias && <MensajeError>{errorCarga}</MensajeError>}
      {colonias && <SelectorColonia colonias={colonias} elegida={preferencias?.coloniaId} alElegir={elegirColonia} />}
    </Pantalla>
  );
}

const s = StyleSheet.create({
  filaSwitch: { flexDirection: "row", alignItems: "center", gap: espacio.m, minHeight: ALTO_BOTON },
});
