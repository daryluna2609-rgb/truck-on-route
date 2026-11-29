import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { mensajeDeError } from "../comun/errores";
import { colores, espacio, radio, sombra, texto } from "../comun/tema";
import { horarioDe, type Aviso, type Colonia, type Inicio } from "../comun/types";
import { Boton, Cargando, Dato, Icono, MensajeError, Pantalla, Seccion, Tarjeta, Texto } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { EstadoCamion } from "../mapa/EstadoCamion";
import { formatearHoraCorta } from "../mapa/frescura";
import { formatearHorario } from "../rutas/horario";
import { BuscadorColonias } from "./BuscadorColonias";

const DIA_MS = 24 * 3_600_000;

/**
 * Pantalla principal, con el diseño de la app de Android: buscador de colonias, tarjeta del
 * camión, información de la ruta y notificaciones. Rutas y camión quedan a ≤ 3 pasos
 * (Principio IV): "Ver mapa" abre el mapa en 1 paso; Rutas → ruta → mapa en 2.
 */
export function InicioScreen() {
  const { preferencias, guardarPreferencias } = useSesion();
  const [buscada, setBuscada] = useState<Colonia | null>(null);
  const viendoOtra = !!buscada && buscada.id !== preferencias?.coloniaId;
  const { datos, error, cargando, recargar } = usePeticion<Inicio>(
    viendoOtra ? `/inicio?colonia=${encodeURIComponent(buscada.id)}` : "/inicio",
    5_000,
  );
  const { datos: colonias } = usePeticion<Colonia[]>("/colonias");
  const [desde] = useState(() => new Date(Date.now() - DIA_MS).toISOString());
  const { datos: avisos } = usePeticion<Aviso[]>(`/avisos?desde=${encodeURIComponent(desde)}`, 30_000);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  // Mientras llega la respuesta de la colonia nueva, no mostramos la anterior con otro nombre.
  const mostrados = datos && (!viendoOtra || datos.colonia?.id === buscada.id) ? datos : null;

  async function hacerMiColonia(c: Colonia) {
    setErrorGuardar(null);
    try {
      await guardarPreferencias({ coloniaId: c.id });
      setBuscada(null);
    } catch (err) {
      setErrorGuardar(mensajeDeError(err));
    }
  }

  return (
    <Pantalla alRecargar={recargar}>
      <BuscadorColonias colonias={colonias ?? []} alElegir={setBuscada} />

      {viendoOtra && (
        <View style={s.viendo}>
          <Icono nombre="travel-explore" color={colores.camion} />
          <Text style={s.textoViendo}>
            Viendo <Text style={{ fontWeight: "800" }}>{buscada.nombre}</Text>
          </Text>
          <Pressable onPress={() => setBuscada(null)} accessibilityRole="button" hitSlop={8} style={s.accionViendo}>
            <Text style={s.textoAccion}>{preferencias?.coloniaId ? "Volver a mi colonia" : "Cerrar"}</Text>
          </Pressable>
        </View>
      )}
      {viendoOtra && (
        <Boton titulo={`Vivo en ${buscada.nombre}`} icono="home" secundario onPress={() => hacerMiColonia(buscada)} />
      )}
      {errorGuardar && <MensajeError>{errorGuardar}</MensajeError>}

      {cargando && !mostrados && <Cargando />}
      {error && !mostrados && <MensajeError>{error}</MensajeError>}

      {mostrados && !mostrados.colonia && !viendoOtra && (
        <Tarjeta onPress={() => router.push("/ajustes")} etiqueta="Elegir mi colonia">
          <Icono nombre="add-home" tamano={44} />
          <Texto estilo={s.fuerte}>Elige tu colonia</Texto>
          <Texto>Así te diremos cuánto falta para que llegue el camión y te avisaremos cuando esté cerca. También puedes buscar una colonia arriba.</Texto>
          <Text style={s.enlace}>Elegir ahora  ›</Text>
        </Tarjeta>
      )}

      {mostrados?.colonia && mostrados.rutas.length === 0 && (
        <Tarjeta>
          <Texto estilo={s.fuerte}>Por ahora ninguna ruta pasa por {viendoOtra ? "esta colonia" : "tu colonia"}.</Texto>
          <Texto suave>Revisa las rutas disponibles o busca una colonia cercana.</Texto>
        </Tarjeta>
      )}

      {mostrados?.colonia &&
        mostrados.rutas.map((r) => (
          <View key={r.id} style={{ gap: espacio.m }}>
            {mostrados.rutas.length > 1 && <Seccion>Ruta {r.nombre}</Seccion>}
            <EstadoCamion ruta={r} enVivo={r.enVivo} coloniaId={mostrados.colonia!.id} onPress={() => router.push(`/rutas/${r.id}`)} />
            <Tarjeta onPress={() => router.push(`/rutas/${r.id}`)} etiqueta={`Información de la ruta ${r.nombre}`}>
              <Text style={s.tituloTarjeta}>Información de ruta</Text>
              <Dato icono="route" titulo="Ruta" valor={r.nombre} />
              <Dato icono="event" titulo="Horario" valor={`${formatearHorario(horarioDe(r))} (inicio aproximado)`} />
              <Dato icono="place" titulo={viendoOtra ? "Colonia" : "Tu colonia"} valor={mostrados.colonia!.nombre} />
            </Tarjeta>
          </View>
        ))}

      {!viendoOtra && mostrados?.colonia && preferencias && !preferencias.notificaciones && (
        <Tarjeta tono="aviso" onPress={() => router.push("/ajustes")} etiqueta="Activar avisos">
          <View style={s.fila}>
            <Icono nombre="notifications-off" color={colores.aviso} />
            <Texto estilo={s.fuerte}>Tus avisos están apagados</Texto>
          </View>
          <Texto>Actívalos y te avisamos unos minutos antes de que llegue el camión.</Texto>
        </Tarjeta>
      )}

      <Seccion>Notificaciones</Seccion>
      {avisos && avisos.length > 0 ? (
        [...avisos]
          .reverse()
          .slice(0, 3)
          .map((a) => <Notificacion key={a.recorridoId + a.enviado} aviso={a} />)
      ) : (
        <View style={s.notificacion}>
          <View style={[s.punto, { backgroundColor: colores.apagado }]} />
          <View style={{ flex: 1 }}>
            <Text style={s.tituloNotificacion}>Sin avisos hoy</Text>
            <Text style={s.textoNotificacion}>Cuando el camión esté cerca de tu colonia, el aviso aparecerá aquí.</Text>
          </View>
        </View>
      )}

      <Boton titulo="Ver todas las rutas y horarios" icono="map" secundario onPress={() => router.push("/rutas")} />
    </Pantalla>
  );
}

function Notificacion({ aviso }: { aviso: Aviso }) {
  return (
    <Pressable
      onPress={() => router.push(`/rutas/${aviso.rutaId}`)}
      accessibilityRole="button"
      style={({ pressed }) => [s.notificacion, pressed && { opacity: 0.85 }]}
    >
      <View style={s.punto} />
      <View style={{ flex: 1 }}>
        <Text style={s.tituloNotificacion}>{aviso.title}</Text>
        <Text style={s.textoNotificacion}>{aviso.body}</Text>
      </View>
      <Text style={s.hora}>{formatearHoraCorta(new Date(aviso.enviado))}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  fuerte: { fontWeight: "800", fontSize: texto.subtitulo },
  enlace: { color: colores.primario, fontWeight: "700", fontSize: texto.normal },
  fila: { flexDirection: "row", alignItems: "center", gap: espacio.s },
  tituloTarjeta: { fontSize: texto.subtitulo, fontWeight: "800", color: colores.primario },
  viendo: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: "#e3ecfa",
    borderRadius: radio.m,
    padding: espacio.m,
  },
  textoViendo: { flex: 1, fontSize: texto.normal, color: colores.texto },
  accionViendo: { minHeight: 44, justifyContent: "center" },
  textoAccion: { color: colores.camion, fontWeight: "800", fontSize: texto.chico },
  notificacion: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.m,
    backgroundColor: colores.tarjeta,
    borderRadius: radio.l,
    padding: espacio.m + 4,
    ...sombra,
  },
  punto: { width: 12, height: 12, borderRadius: 6, backgroundColor: colores.primarioVivo },
  tituloNotificacion: { fontSize: texto.normal, fontWeight: "800", color: colores.texto },
  textoNotificacion: { fontSize: texto.chico, color: colores.suave, lineHeight: 22 },
  hora: { fontSize: texto.chico, color: colores.suave, fontWeight: "600" },
});
