import { router } from "expo-router";
import { View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { espacio } from "../comun/tema";
import { horarioDe, type Ruta } from "../comun/types";
import { Cargando, Dato, Insignia, MensajeError, Pantalla, Tarjeta, Texto } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { formatearHorario } from "./horario";

const pasaPor = (r: Ruta, coloniaId: string | null | undefined) => !!coloniaId && r.colonias.some((c) => c.id === coloniaId);

/** Primero las rutas que pasan por la colonia del usuario; el resto conserva su orden. */
function ordenarRutas(rutas: Ruta[], coloniaId: string | null | undefined): Ruta[] {
  return [...rutas].sort((a, b) => Number(pasaPor(b, coloniaId)) - Number(pasaPor(a, coloniaId)));
}

export function RutasScreen() {
  const { preferencias } = useSesion();
  const { datos: rutas, cargando, error, recargar } = usePeticion<Ruta[]>("/rutas");
  const mia = preferencias?.coloniaId;

  return (
    <Pantalla alRecargar={recargar}>
      <Texto suave>Toca una ruta para ver su recorrido y dónde va el camión.</Texto>
      {cargando && !rutas && <Cargando />}
      {error && !rutas && <MensajeError>{error}</MensajeError>}
      {rutas?.length === 0 && <Texto>Aún no hay rutas registradas.</Texto>}
      {ordenarRutas(rutas ?? [], mia).map((r) => {
        const pasaPorMiColonia = pasaPor(r, mia);
        return (
          <Tarjeta key={r.id} onPress={() => router.push(`/rutas/${r.id}`)} etiqueta={`Ruta ${r.nombre}`}>
            <View style={{ flexDirection: "row", gap: espacio.s, flexWrap: "wrap" }}>
              {pasaPorMiColonia && <Insignia texto="Pasa por tu colonia" tono="verde" />}
            </View>
            <Texto estilo={{ fontWeight: "800", fontSize: 21 }}>{r.nombre}</Texto>
            <Dato tono="azul" icono="event" titulo="Horario" valor={formatearHorario(horarioDe(r))} />
            <Dato tono="ambar" icono="location-city" titulo="Colonias" valor={r.colonias.map((c) => c.nombre).join(" → ")} />
            <Dato icono="local-shipping" titulo="Camión" valor={r.camion?.nombre ?? "Sin camión asignado"} />
          </Tarjeta>
        );
      })}
    </Pantalla>
  );
}
