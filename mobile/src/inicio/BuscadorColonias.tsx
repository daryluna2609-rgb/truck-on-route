import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ALTO_BOTON, colores, espacio, radio, sombra, texto } from "../comun/tema";
import type { Colonia } from "../comun/types";
import { Icono } from "../comun/ui";
import { filtrarColonias } from "./busqueda";

/** Buscador de colonias con sugerencias, como el de la app de Android, pero con las colonias reales. */
export function BuscadorColonias({ colonias, alElegir }: { colonias: Colonia[]; alElegir: (c: Colonia) => void }) {
  const [busqueda, setBusqueda] = useState("");
  const sugerencias = filtrarColonias(colonias, busqueda);
  const sinResultados = busqueda.trim() !== "" && sugerencias.length === 0;

  function elegir(c: Colonia) {
    setBusqueda("");
    alElegir(c);
  }

  return (
    <View style={{ gap: espacio.xs }}>
      <View style={s.caja}>
        <Icono nombre="search" tamano={28} />
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar otra colonia…"
          placeholderTextColor={colores.suave}
          accessibilityLabel="Buscar colonia"
          style={s.entrada}
          returnKeyType="search"
          onSubmitEditing={() => sugerencias[0] && elegir(sugerencias[0])}
        />
        {busqueda !== "" && (
          <Pressable onPress={() => setBusqueda("")} accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={12}>
            <Icono nombre="close" color={colores.suave} />
          </Pressable>
        )}
      </View>
      {(sugerencias.length > 0 || sinResultados) && (
        <View style={s.lista} accessibilityRole="list">
          {sugerencias.map((c, i) => (
            <Pressable
              key={c.id}
              onPress={() => elegir(c)}
              accessibilityRole="button"
              accessibilityLabel={`Ver ${c.nombre}`}
              style={({ pressed }) => [s.opcion, i > 0 && s.separador, pressed && { backgroundColor: colores.primarioClaro }]}
            >
              <Icono nombre="location-on" color={colores.suave} />
              <Text style={s.textoOpcion}>{c.nombre}</Text>
            </Pressable>
          ))}
          {sinResultados && <Text style={s.vacio}>No encontramos esa colonia. Revisa cómo se escribe.</Text>}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  caja: {
    minHeight: ALTO_BOTON + 4,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: colores.tarjeta,
    borderRadius: radio.m,
    borderWidth: 1.5,
    borderColor: colores.borde,
    paddingHorizontal: espacio.m,
  },
  entrada: { flex: 1, minHeight: ALTO_BOTON, fontSize: texto.normal, color: colores.texto },
  lista: { backgroundColor: colores.tarjeta, borderRadius: radio.m, paddingVertical: espacio.xs, ...sombra },
  opcion: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: espacio.s, paddingHorizontal: espacio.m },
  separador: { borderTopWidth: 1, borderColor: colores.gris },
  textoOpcion: { fontSize: texto.normal, color: colores.texto },
  vacio: { padding: espacio.m, fontSize: texto.chico, color: colores.suave },
});
