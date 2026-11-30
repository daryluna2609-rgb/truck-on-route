import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { primerNombre, saludoDelDia } from "../comun/Encabezado";
import { mensajeDeError } from "../comun/errores";
import { EscenaBienvenida } from "../comun/ilustraciones";
import { SelectorColonia } from "../comun/SelectorColonia";
import { colores, espacio, radio, sombra, texto } from "../comun/tema";
import { horarioDe, type Aviso, type Colonia, type Inicio } from "../comun/types";
import { Boton, Cargando, Dato, Icono, Indicador, MensajeError, Pantalla, Seccion, Subrayado, Tarjeta, Texto } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { EstadoCamion } from "../mapa/EstadoCamion";
import { formatearHoraCorta } from "../mapa/frescura";
import { activarAvisos } from "../notificaciones/avisos";
import { formatearHorario } from "../rutas/horario";
import { BuscadorColonias } from "./BuscadorColonias";

const DIA_MS = 24 * 3_600_000;

/**
 * Pantalla principal. Responde primero lo que el vecino quiere saber (¿cuándo pasa el
 * camión por mi colonia?) y deja lo demás debajo. Rutas y camión quedan a ≤ 3 pasos
 * (Principio IV): "Ver mapa" abre el mapa en 1 paso; Rutas → ruta → mapa en 2.
 */
export function InicioScreen() {
  const { usuario, preferencias, guardarPreferencias } = useSesion();
  const [buscada, setBuscada] = useState<Colonia | null>(null);
  const [pasoAvisos, setPasoAvisos] = useState(false);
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
  const sinColonia = !preferencias?.coloniaId;

  async function elegirMiColonia(c: Colonia, desdeBienvenida: boolean) {
    setErrorGuardar(null);
    try {
      await guardarPreferencias({ coloniaId: c.id });
      setBuscada(null);
      // Paso 2 de la bienvenida: explicar los avisos antes de pedir el permiso (Principio V).
      if (desdeBienvenida && preferencias?.notificaciones !== false) setPasoAvisos(true);
      recargar();
    } catch (err) {
      setErrorGuardar(mensajeDeError(err));
    }
  }

  return (
    <Pantalla alRecargar={recargar}>
      <Bienvenida nombre={usuario?.nombre} />

      {!sinColonia && !viendoOtra && mostrados?.colonia && (
        <View style={s.indicadores}>
          <Indicador
            icono="map"
            tono="verde"
            valor={String(mostrados.rutas.length)}
            etiqueta={mostrados.rutas.length === 1 ? "Ruta por tu colonia" : "Rutas por tu colonia"}
            onPress={() => router.navigate("/rutas")}
          />
          <Indicador
            icono="notifications-active"
            tono="rojo"
            valor={String(avisos?.length ?? 0)}
            etiqueta={avisos?.length === 1 ? "Aviso de hoy" : "Avisos de hoy"}
            onPress={() => router.navigate("/ajustes")}
          />
        </View>
      )}

      {/* ¿Qué colonia estoy viendo? */}
      {viendoOtra ? (
        <View style={[s.fila, s.viendo]}>
          <Icono nombre="travel-explore" color={colores.camion} />
          <Text style={s.textoFila}>
            Viendo <Text style={{ fontWeight: "800" }}>{buscada.nombre}</Text>
          </Text>
          <Pressable onPress={() => setBuscada(null)} accessibilityRole="button" hitSlop={8} style={s.accion}>
            <Text style={[s.textoAccion, { color: colores.camion }]}>{sinColonia ? "Cerrar" : "Volver a la mía"}</Text>
          </Pressable>
        </View>
      ) : (
        !sinColonia &&
        mostrados?.colonia && (
          <View style={s.fila}>
            <Icono nombre="location-on" color={colores.naranja} />
            <Text style={s.textoFila}>
              Tu colonia: <Text style={{ fontWeight: "800" }}>{mostrados.colonia.nombre}</Text>
            </Text>
            <Pressable onPress={() => router.navigate("/ajustes")} accessibilityRole="button" accessibilityLabel="Cambiar mi colonia" hitSlop={8} style={s.accion}>
              <Text style={s.textoAccion}>Cambiar</Text>
            </Pressable>
          </View>
        )
      )}
      {viendoOtra && <Boton titulo={`Vivo en ${buscada.nombre}`} icono="home" secundario onPress={() => elegirMiColonia(buscada, sinColonia)} />}
      {errorGuardar && <MensajeError>{errorGuardar}</MensajeError>}

      {/* Bienvenida, paso 1: elegir la colonia aquí mismo. */}
      {sinColonia && !viendoOtra && (
        <Tarjeta>
          <Text style={s.paso}>PASO 1 DE 2</Text>
          <Text style={s.tituloTarjeta}>¿En qué colonia vives?</Text>
          <Texto suave>Con tu colonia te decimos cuánto falta para que llegue el camión.</Texto>
          {colonias ? <SelectorColonia colonias={colonias} elegida={null} alElegir={(c) => elegirMiColonia(c, true)} /> : <Cargando />}
        </Tarjeta>
      )}

      {/* Bienvenida, paso 2: explicar y luego pedir el permiso de avisos. */}
      {pasoAvisos && !viendoOtra && <PasoAvisos alTerminar={() => setPasoAvisos(false)} />}

      {!sinColonia || viendoOtra ? (
        <>
          {cargando && !mostrados && <Cargando />}
          {error && !mostrados && <MensajeError>{error}</MensajeError>}

          {mostrados?.colonia && mostrados.rutas.length === 0 && (
            <Tarjeta>
              <View style={s.filaIcono}>
                <Icono nombre="wrong-location" tamano={32} color={colores.aviso} />
                <Texto estilo={[s.fuerte, { flex: 1 }]}>Por ahora ninguna ruta pasa por {viendoOtra ? "esta colonia" : "tu colonia"}</Texto>
              </View>
              <Texto suave>El piloto cubre solo algunas colonias. Puedes ver las rutas que sí existen o elegir una colonia cercana.</Texto>
              <Boton titulo="Ver rutas disponibles" icono="map" onPress={() => router.navigate("/rutas")} />
              {!viendoOtra && <Boton titulo="Cambiar mi colonia" icono="edit-location-alt" secundario onPress={() => router.navigate("/ajustes")} />}
            </Tarjeta>
          )}

          {mostrados?.colonia &&
            mostrados.rutas.map((r) => (
              <View key={r.id} style={{ gap: espacio.m }}>
                {mostrados.rutas.length > 1 && <Seccion>Ruta {r.nombre}</Seccion>}
                <EstadoCamion ruta={r} enVivo={r.enVivo} coloniaId={mostrados.colonia!.id} onPress={() => router.push(`/rutas/${r.id}`)} />
                <Tarjeta onPress={() => router.push(`/rutas/${r.id}`)} etiqueta={`Ver la ruta ${r.nombre}`}>
                  <Dato icono="route" titulo="Ruta" valor={r.nombre} />
                  <Dato tono="azul" icono="event" titulo="Días y hora" valor={`${formatearHorario(horarioDe(r))} (aprox.)`} />
                  <Text style={s.enlace}>Ver recorrido completo  ›</Text>
                </Tarjeta>
              </View>
            ))}

          {!viendoOtra && !pasoAvisos && preferencias && !preferencias.notificaciones && (
            <Tarjeta tono="aviso" onPress={() => router.navigate("/ajustes")} etiqueta="Activar avisos">
              <View style={s.filaIcono}>
                <Icono nombre="notifications-off" color={colores.aviso} />
                <Texto estilo={s.fuerte}>Tus avisos están apagados</Texto>
              </View>
              <Texto>Actívalos y te avisamos unos minutos antes de que llegue el camión.</Texto>
              <Text style={[s.enlace, { color: colores.aviso }]}>Activar avisos  ›</Text>
            </Tarjeta>
          )}
        </>
      ) : null}

      {/* Secundario: consultar otra colonia (p. ej. la de un familiar o el trabajo). */}
      {!sinColonia && (
        <>
          <Seccion>¿Ver otra colonia?</Seccion>
          <BuscadorColonias colonias={(colonias ?? []).filter((c) => c.id !== preferencias?.coloniaId)} alElegir={setBuscada} />
        </>
      )}

      {!sinColonia && (
        <>
          <Seccion>Notificaciones de hoy</Seccion>
          {avisos && avisos.length > 0 ? (
            [...avisos]
              .reverse()
              .slice(0, 3)
              .map((a) => <Notificacion key={a.recorridoId + a.enviado} aviso={a} />)
          ) : (
            <View style={s.notificacion}>
              <Icono nombre="notifications-none" color={colores.apagado} />
              <View style={{ flex: 1 }}>
                <Text style={s.tituloNotificacion}>Sin avisos por ahora</Text>
                <Text style={s.textoNotificacion}>Cuando el camión esté cerca de tu colonia, el aviso aparecerá aquí.</Text>
              </View>
            </View>
          )}
        </>
      )}

      <Boton titulo="Ver todas las rutas y horarios" icono="map" secundario onPress={() => router.navigate("/rutas")} />
    </Pantalla>
  );
}

/** Tarjeta de bienvenida con el camión, como la del panel de administración. */
function Bienvenida({ nombre }: { nombre?: string | null }) {
  const quien = primerNombre(nombre);
  return (
    <View style={s.bienvenida}>
      <View style={s.bienvenidaTexto}>
        <Text style={s.hola} accessibilityRole="header">
          {quien ? `¡Hola, ${quien}!` : `¡${saludoDelDia()}!`} <Text accessible={false}>👋</Text>
        </Text>
        <Text style={s.lema}>Entérate cuándo pasa el camión de la basura por tu colonia.</Text>
        <Subrayado />
      </View>
      <EscenaBienvenida alto={128} />
    </View>
  );
}

/** Explica para qué son los avisos y solo entonces pide el permiso. */
function PasoAvisos({ alTerminar }: { alTerminar: () => void }) {
  const { guardarPreferencias } = useSesion();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [activando, setActivando] = useState(false);

  async function si() {
    setActivando(true);
    const ok = await activarAvisos();
    setActivando(false);
    if (!ok) {
      setMensaje("No diste permiso. Puedes activarlo después en \"Mi colonia\"; mientras tanto, consulta aquí cuándo llega el camión.");
      await guardarPreferencias({ notificaciones: false }).catch(() => {});
      return;
    }
    alTerminar();
  }

  async function ahoraNo() {
    await guardarPreferencias({ notificaciones: false }).catch(() => {});
    alTerminar();
  }

  return (
    <Tarjeta tono="vivo">
      <Text style={s.paso}>PASO 2 DE 2</Text>
      <View style={s.filaIcono}>
        <Icono nombre="notifications-active" tamano={32} />
        <Text style={[s.tituloTarjeta, { flex: 1 }]}>¿Te avisamos cuando el camión esté cerca?</Text>
      </View>
      <Texto>Te mandamos un solo aviso por recorrido, unos 5 minutos antes de que llegue a tu colonia. Así sacas la basura a tiempo.</Texto>
      {mensaje ? (
        <>
          <Texto estilo={{ color: colores.aviso, fontWeight: "600" }}>{mensaje}</Texto>
          <Boton titulo="Entendido" onPress={alTerminar} secundario />
        </>
      ) : (
        <>
          <Boton titulo="Sí, avísame" icono="notifications-active" onPress={si} cargando={activando} />
          <Boton titulo="Ahora no" secundario onPress={ahoraNo} />
        </>
      )}
    </Tarjeta>
  );
}

function Notificacion({ aviso }: { aviso: Aviso }) {
  return (
    <Pressable
      onPress={() => router.push(`/rutas/${aviso.rutaId}`)}
      accessibilityRole="button"
      accessibilityHint="Abre la ruta en el mapa"
      style={({ pressed }) => [s.notificacion, pressed && { opacity: 0.85 }]}
    >
      <Icono nombre="local-shipping" color={colores.primarioVivo} />
      <View style={{ flex: 1 }}>
        <Text style={s.tituloNotificacion}>{aviso.title}</Text>
        <Text style={s.textoNotificacion}>{aviso.body}</Text>
      </View>
      <Text style={s.hora}>{formatearHoraCorta(new Date(aviso.enviado))}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  bienvenida: {
    backgroundColor: colores.tarjeta,
    experimental_backgroundImage: "linear-gradient(180deg, #ffffff 0%, #f4fbf6 100%)",
    borderRadius: radio.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#edf3ef",
    ...sombra,
  },
  bienvenidaTexto: { paddingHorizontal: espacio.l, paddingTop: espacio.l, gap: espacio.s },
  hola: { fontSize: 30, fontWeight: "800", color: colores.texto, letterSpacing: -0.5 },
  lema: { fontSize: texto.normal - 1, color: "#33443b", lineHeight: 24 },
  indicadores: { flexDirection: "row", gap: espacio.m },
  fuerte: { fontWeight: "800", fontSize: texto.subtitulo },
  enlace: { color: colores.primario, fontWeight: "700", fontSize: texto.normal, marginTop: espacio.xs },
  filaIcono: { flexDirection: "row", alignItems: "center", gap: espacio.s },
  paso: { fontSize: 14, fontWeight: "800", letterSpacing: 1, color: colores.primario },
  tituloTarjeta: { fontSize: texto.subtitulo, fontWeight: "800", color: colores.texto },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: colores.tarjeta,
    borderRadius: radio.m,
    paddingLeft: espacio.m,
    paddingRight: espacio.xs,
    minHeight: 56,
    ...sombra,
  },
  viendo: { backgroundColor: "#e3ecfa" },
  textoFila: { flex: 1, fontSize: texto.normal, color: colores.texto },
  accion: { minHeight: 48, justifyContent: "center", paddingHorizontal: espacio.m },
  textoAccion: { color: colores.primario, fontWeight: "800", fontSize: texto.chico },
  notificacion: {
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.m,
    backgroundColor: colores.tarjeta,
    borderRadius: radio.l,
    padding: espacio.m + 4,
    ...sombra,
  },
  tituloNotificacion: { fontSize: texto.normal, fontWeight: "800", color: colores.texto },
  textoNotificacion: { fontSize: texto.chico, color: colores.suave, lineHeight: 22 },
  hora: { fontSize: texto.chico, color: colores.suave, fontWeight: "600" },
});
