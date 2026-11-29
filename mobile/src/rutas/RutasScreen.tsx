import { router } from "expo-router";
import { View } from "react-native";
import { useSesion } from "../auth/AuthContext";
import { espacio } from "../comun/tema";
import { horarioDe, type Ruta } from "../comun/types";
import { Cargando, Dato, Insignia, MensajeError, Pantalla, Tarjeta, Texto } from "../comun/ui";
import { usePeticion } from "../comun/usePeticion";
import { formatearHorario } from "./horario";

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
      {rutas?.map((r) => {
        const pasaPorMiColonia = !!mia && r.colonias.some((c) => c.id === mia);
        return (
          <Tarjeta key={r.id} onPress={() => router.push(`/rutas/${r.id}`)} etiqueta={`Ruta ${r.nombre}`}>
            <View style={{ flexDirection: "row", gap: espacio.s, flexWrap: "wrap" }}>
              {pasaPorMiColonia && <Insignia texto="Pasa por tu colonia" tono="verde" />}
            </View>
            <Texto estilo={{ fontWeight: "800", fontSize: 21 }}>{r.nombre}</Texto>
            <Dato icono="event" titulo="Horario" valor={formatearHorario(horarioDe(r))} />
            <Dato icono="location-city" titulo="Colonias" valor={r.colonias.map((c) => c.nombre).join(" → ")} />
            <Dato icono="local-shipping" titulo="Camión" valor={r.camion?.nombre ?? "Sin camión asignado"} />
          </Tarjeta>
        );
      })}
    </Pantalla>
  );
}
