import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { filtrarColonias } from "../inicio/busqueda";
import { ALTO_BOTON, colores, espacio, radio, texto } from "./tema";
import type { Colonia } from "./types";
import { Icono } from "./ui";

/** Con más colonias que esto, se muestra un buscador arriba de la lista. */
const CON_BUSCADOR = 6;

/**
 * Lista de colonias para elegir una, con buscador cuando son muchas. La elegida queda
 * marcada; tocar otra la cambia en un solo paso.
 */
export function SelectorColonia({
  colonias,
  elegida,
  alElegir,
}: {
  colonias: Colonia[];
  elegida: string | null | undefined;
  alElegir: (c: Colonia) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const visibles = busqueda.trim() ? filtrarColonias(colonias, busqueda, colonias.length) : colonias;

  return (
    <View style={{ gap: espacio.s }}>
      {colonias.length > CON_BUSCADOR && (
        <View style={s.buscador}>
          <Icono nombre="search" />
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Escribe el nombre de tu colonia"
            placeholderTextColor={colores.suave}
            accessibilityLabel="Buscar colonia"
            style={s.entrada}
          />
          {busqueda !== "" && (
            <Pressable onPress={() => setBusqueda("")} accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={12}>
              <Icono nombre="close" color={colores.suave} />
            </Pressable>
          )}
        </View>
      )}
      <View style={{ gap: espacio.s }} accessibilityRole="radiogroup">
        {visibles.map((c) => {
          const marcada = elegida === c.id;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: marcada }}
              accessibilityLabel={c.nombre}
              onPress={() => alElegir(c)}
              style={({ pressed }) => [s.opcion, marcada && s.opcionMarcada, pressed && { opacity: 0.8 }]}
            >
              <Icono nombre={marcada ? "radio-button-checked" : "radio-button-unchecked"} color={marcada ? colores.primario : colores.suave} />
              <Text style={[s.nombre, marcada && { fontWeight: "800", color: colores.primario }]}>{c.nombre}</Text>
              {marcada && <Icono nombre="check" />}
            </Pressable>
          );
        })}
        {visibles.length === 0 && <Text style={s.vacio}>No encontramos esa colonia. Revisa cómo se escribe.</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  buscador: {
    minHeight: ALTO_BOTON,
    flexDirection: "row",
    alignItems: "center",
    gap: espacio.s,
    backgroundColor: colores.campo,
    borderRadius: radio.m,
    paddingHorizontal: espacio.m,
  },
  entrada: { flex: 1, minHeight: ALTO_BOTON, fontSize: texto.normal, color: colores.texto },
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
  opcionMarcada: { borderColor: colores.primario, backgroundColor: colores.primarioClaro },
  nombre: { flex: 1, fontSize: texto.normal, color: colores.texto },
  vacio: { padding: espacio.s, fontSize: texto.chico, color: colores.suave },
});
