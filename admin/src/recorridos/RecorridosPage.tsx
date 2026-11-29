import { collection, limit, orderBy, query, where } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { mensajeDeError } from "../comun/errores";
import { callables, db } from "../comun/firebase";
import type { Camion, Recorrido } from "../comun/types";
import { useColeccion } from "../comun/useColeccion";
import { estadoOperativo, ETIQUETAS } from "./estado";

const hora = (d: Date | null | undefined) =>
  d ? d.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" }) : "—";

export function RecorridosPage() {
  const qCamiones = useMemo(() => query(collection(db, "trucks"), orderBy("name")), []);
  const qActivos = useMemo(() => query(collection(db, "trips"), where("status", "==", "active")), []);
  const qFinalizados = useMemo(
    () => query(collection(db, "trips"), where("status", "==", "finished"), orderBy("endedAt", "desc"), limit(20)),
    [],
  );
  const { datos: camiones, error } = useColeccion<Camion>(qCamiones);
  const { datos: activos } = useColeccion<Recorrido>(qActivos);
  const { datos: finalizados } = useColeccion<Recorrido>(qFinalizados);

  const [ahora, setAhora] = useState(() => new Date());
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);

  async function accion(id: string, fn: () => Promise<unknown>) {
    setOcupado(id);
    setMensaje(null);
    try {
      await fn();
    } catch (err) {
      setMensaje(mensajeDeError(err));
    } finally {
      setOcupado(null);
    }
  }

  return (
    <section>
      <h2>Recorridos y estado de camiones</h2>
      {error && <p className="error">{error}</p>}
      {mensaje && <p className="error" role="alert">{mensaje}</p>}

      <table>
        <thead>
          <tr><th>Camión</th><th>Estado</th><th>Última ubicación</th><th /></tr>
        </thead>
        <tbody>
          {camiones.map((c) => {
            const trip = activos.find((t) => t.id === c.activeTripId);
            const ultima = c.lastSeenAt?.toDate() ?? null;
            const estado = estadoOperativo(c, trip?.lastLocation?.recordedAt.toDate() ?? null, ahora);
            return (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td><span className={`estado ${estado}`}>{ETIQUETAS[estado]}</span></td>
                <td>{hora(ultima)}</td>
                <td>
                  {trip ? (
                    <button
                      className="peligro"
                      disabled={ocupado === c.id}
                      onClick={() => confirm(`¿Finalizar el recorrido de ${c.name}?`) &&
                        accion(c.id, () => callables.endTrip({ tripId: trip.id }))}
                    >
                      Finalizar recorrido
                    </button>
                  ) : (
                    <button
                      disabled={ocupado === c.id || estado !== "disponible"}
                      onClick={() => accion(c.id, () => callables.startTrip({ truckId: c.id }))}
                    >
                      Iniciar recorrido
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>Últimos recorridos finalizados</h3>
      <table>
        <thead>
          <tr><th>Ruta</th><th>Camión</th><th>Inicio</th><th>Fin</th><th>Cierre</th></tr>
        </thead>
        <tbody>
          {finalizados.map((t) => (
            <tr key={t.id}>
              <td>{t.routeName}</td>
              <td>{t.truckName}</td>
              <td>{hora(t.startedAt?.toDate())}</td>
              <td>{hora(t.endedAt?.toDate())}</td>
              <td>{t.endedReason === "auto" ? "Automático (12 h sin señal)" : "Manual"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
