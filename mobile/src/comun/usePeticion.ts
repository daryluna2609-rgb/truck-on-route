import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { api } from "./api";
import { mensajeDeError } from "./errores";

/**
 * Consulta la API mientras la pantalla está visible y la repite cada `cadaMs`.
 * Si falla, conserva los últimos datos que llegaron (para mostrarlos sin internet).
 */
export function usePeticion<T>(ruta: string | null, cadaMs?: number) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const rutaActual = useRef(ruta);
  rutaActual.current = ruta;

  const recargar = useCallback(async () => {
    if (!rutaActual.current) return setCargando(false);
    try {
      setDatos(await api<T>(rutaActual.current));
      setError(null);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      recargar();
      if (!cadaMs) return;
      const t = setInterval(recargar, cadaMs);
      return () => clearInterval(t);
    }, [recargar, cadaMs, ruta]),
  );

  return { datos, error, cargando, recargar };
}
