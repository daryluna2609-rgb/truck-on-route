import { onSnapshot, type Query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { mensajeDeError } from "./errores";

/** Suscripción en tiempo real a una consulta; `q` debe ser estable (useMemo). */
export function useColeccion<T>(q: Query | null) {
  const [datos, setDatos] = useState<T[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!q) return;
    return onSnapshot(
      q,
      (snap) => {
        setDatos(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
        setCargando(false);
        setError(null);
      },
      (err) => {
        setError(mensajeDeError(err));
        setCargando(false);
      },
    );
  }, [q]);

  return { datos, cargando, error };
}
