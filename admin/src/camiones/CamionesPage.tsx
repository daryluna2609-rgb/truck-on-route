import { collection, doc, orderBy, query, updateDoc } from "firebase/firestore";
import { useMemo, useState, type FormEvent } from "react";
import { mensajeDeError } from "../comun/errores";
import { callables, db } from "../comun/firebase";
import type { Camion, Ruta } from "../comun/types";
import { useColeccion } from "../comun/useColeccion";
import { validarCamion, type Errores } from "../comun/validacion";
import { asignarRuta } from "./asignar";

export function CamionesPage() {
  const qCamiones = useMemo(() => query(collection(db, "trucks"), orderBy("name")), []);
  const qRutas = useMemo(() => query(collection(db, "routes"), orderBy("name")), []);
  const { datos: camiones, error } = useColeccion<Camion>(qCamiones);
  const { datos: rutas } = useColeccion<Ruta>(qRutas);

  const [nombre, setNombre] = useState("");
  const [placas, setPlacas] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [token, setToken] = useState<{ camion: string; valor: string } | null>(null);

  async function registrar(e: FormEvent) {
    e.preventDefault();
    const errs = validarCamion({ name: nombre, plate: placas });
    setErrores(errs);
    if (Object.keys(errs).length) return;
    try {
      const { data } = await callables.registerTruck({ name: nombre.trim(), plate: placas.trim() });
      setToken({ camion: nombre.trim(), valor: data.deviceToken });
      setNombre("");
      setPlacas("");
    } catch (err) {
      setMensaje(mensajeDeError(err));
    }
  }

  async function regenerar(c: Camion) {
    if (!confirm(`El dispositivo actual de ${c.name} dejará de funcionar hasta configurarle el nuevo token. ¿Continuar?`)) return;
    try {
      const { data } = await callables.regenerateDeviceToken({ truckId: c.id });
      setToken({ camion: c.name, valor: data.deviceToken });
    } catch (err) {
      setMensaje(mensajeDeError(err));
    }
  }

  async function ejecutar(accion: () => Promise<unknown>) {
    setMensaje(null);
    try {
      await accion();
    } catch (err) {
      setMensaje(mensajeDeError(err));
    }
  }

  return (
    <section>
      <h2>Camiones</h2>
      {error && <p className="error">{error}</p>}
      {mensaje && <p className="error" role="alert">{mensaje}</p>}

      {token && (
        <div className="tarjeta destacado" role="status">
          <p><strong>Token del dispositivo GPS de {token.camion}.</strong> Cópialo ahora y configúralo en el dispositivo: no se volverá a mostrar.</p>
          <code className="token">{token.valor}</code>
          <div className="acciones">
            <button onClick={() => navigator.clipboard.writeText(token.valor)}>Copiar</button>
            <button className="secundario" onClick={() => setToken(null)}>Ya lo guardé</button>
          </div>
        </div>
      )}

      <table>
        <thead>
          <tr><th>Camión</th><th>Placas</th><th>Ruta asignada</th><th>Estado</th><th /></tr>
        </thead>
        <tbody>
          {camiones.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{c.plate}</td>
              <td>
                <select
                  value={c.routeId ?? ""}
                  disabled={!!c.activeTripId}
                  title={c.activeTripId ? "Finaliza el recorrido activo para cambiar la ruta" : undefined}
                  onChange={(e) => ejecutar(() => asignarRuta(c, e.target.value || null, rutas))}
                >
                  <option value="">Sin ruta</option>
                  {rutas.filter((r) => r.active).map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </td>
              <td>{c.active ? "Activo" : "Desactivado"}</td>
              <td className="acciones">
                <button className="secundario" onClick={() => regenerar(c)}>Nuevo token</button>
                <button
                  className="secundario"
                  disabled={!!c.activeTripId}
                  onClick={() => ejecutar(() => updateDoc(doc(db, "trucks", c.id), { active: !c.active }))}
                >
                  {c.active ? "Desactivar" : "Activar"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="tarjeta" onSubmit={registrar}>
        <h3>Registrar camión</h3>
        <label>
          Nombre o número económico
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Camión 3" />
        </label>
        {errores.name && <p className="error">{errores.name}</p>}
        <label>
          Placas
          <input value={placas} onChange={(e) => setPlacas(e.target.value)} />
        </label>
        {errores.plate && <p className="error">{errores.plate}</p>}
        <button type="submit">Registrar y generar token</button>
      </form>
    </section>
  );
}
