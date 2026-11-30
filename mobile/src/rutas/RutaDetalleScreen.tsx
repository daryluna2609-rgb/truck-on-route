import { Stack, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { colores, espacio, texto } from "../comun/tema";
import { horarioDe, type EnVivo, type Ruta } from "../comun/types";
import { Cargando, Dato, Insignia, MensajeError, Pantalla, Seccion, Tarjeta, Texto } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { EstadoCamion } from "../mapa/EstadoCamion";
import { MapaEnVivo } from "../mapa/MapaEnVivo";
import { formatearHorario } from "./horario";

/** La ubicación del camión se actualiza cada 5 s mientras la pantalla está abierta. */
const CADA_MS = 5_000;

export function RutaDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { preferencias } = useSesion();
  const { datos: ruta, cargando, error } = usePeticion<Ruta>(`/rutas/${encodeURIComponent(id)}`);
  const { datos: enVivo } = usePeticion<EnVivo>(`/rutas/${encodeURIComponent(id)}/en-vivo`, CADA_MS);

  if (cargando && !ruta) return <Pantalla><Cargando /></Pantalla>;
  if (!ruta) {
    return (
      <Pantalla>
        <MensajeError>{error ?? "Esta ruta ya no está disponible. Regresa y elige otra."}</MensajeError>
      </Pantalla>
    );
  }

  const miColonia = preferencias?.coloniaId && ruta.colonias.some((c) => c.id === preferencias.coloniaId)
    ? preferencias.coloniaId
    : null;
  const etas = enVivo?.activo ? enVivo.etas : {};

  return (
    <Pantalla>
      <Stack.Screen options={{ title: ruta.nombre }} />
      <EstadoCamion ruta={ruta} enVivo={enVivo} coloniaId={miColonia} />
      {ruta.trazo.length >= 2 && <MapaEnVivo ruta={ruta} enVivo={enVivo} miColoniaId={miColonia} />}

      <Tarjeta>
        <Dato tono="azul" icono="event" titulo="Horario" valor={`${formatearHorario(horarioDe(ruta))} (inicio aproximado)`} />
        <Dato
          icono="local-shipping"
          titulo="Camión asignado"
          valor={ruta.camion ? `${ruta.camion.nombre} · placas ${ruta.camion.placas}` : "Sin camión asignado"}
        />
      </Tarjeta>

      <Seccion>Colonias en orden de paso</Seccion>
      <Tarjeta>
        {ruta.colonias.map((c, i) => {
          const eta = etas[c.id];
          const mia = c.id === miColonia;
          return (
            <View key={c.id} style={[s.parada, i > 0 && s.separador]}>
              <View style={[s.numero, mia && { backgroundColor: colores.naranja }, eta?.passed && { backgroundColor: "#9e9e9e" }]}>
                <Text style={s.textoNumero}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Texto estilo={mia ? { fontWeight: "800" } : undefined}>{c.nombre}</Texto>
                {mia && <Texto suave>Tu colonia</Texto>}
              </View>
              {eta && (eta.passed ? <Insignia texto="Ya pasó" /> : <Insignia texto={eta.minutes <= 1 ? "Llegando" : `${eta.minutes} min`} tono="verde" />)}
            </View>
          );
        })}
      </Tarjeta>
    </Pantalla>
  );
}

const s = StyleSheet.create({
  parada: { flexDirection: "row", alignItems: "center", gap: espacio.m, paddingVertical: espacio.s },
  separador: { borderTopWidth: 1, borderColor: colores.gris },
  numero: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colores.primario,
    alignItems: "center",
    justifyContent: "center",
  },
  textoNumero: { color: "#fff", fontWeight: "800", fontSize: texto.chico },
});
