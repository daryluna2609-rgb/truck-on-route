import { useEffect, useState } from "react";

/** Hora actual que se refresca sola, para recalcular si la ubicación sigue vigente. */
export function useAhora(cadaMs = 15_000): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), cadaMs);
    return () => clearInterval(t);
  }, [cadaMs]);
  return ahora;
}
