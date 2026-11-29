import { addDoc, collection, doc, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { useMemo, useState, type FormEvent } from "react";
import { mensajeDeError } from "../comun/errores";
import { db } from "../comun/firebase";
import { MapaEditor } from "../comun/MapaEditor";
import type { Colonia, LatLng, Ruta } from "../comun/types";
import { useColeccion } from "../comun/useColeccion";
import { validarRuta, type Errores } from "../comun/validacion";

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

interface Formulario {
  name: string;
  coloniaIds: string[];
  path: LatLng[];
  days: number[];
  startTime: string;
}

const VACIO: Formulario = { name: "", coloniaIds: [], path: [], days: [], startTime: "07:00" };

export function RutasPage() {
  const qRutas = useMemo(() => query(collection(db, "routes"), orderBy("name")), []);
  const qColonias = useMemo(() => query(collection(db, "colonias"), orderBy("name")), []);
  const { datos: rutas, error } = useColeccion<Ruta>(qRutas);
  const { datos: colonias } = useColeccion<Colonia>(qColonias);

  const [editando, setEditando] = useState<Ruta | null>(null);
  const [f, setF] = useState<Formulario>(VACIO);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  const nombreColonia = (id: string) => colonias.find((c) => c.id === id)?.name ?? "—";

  function editar(r: Ruta | null) {
    setEditando(r);
    setF(r ? { name: r.name, coloniaIds: r.coloniaIds, path: r.path, ...r.schedule } : VACIO);
    setErrores({});
    setErrorGuardar(null);
  }

  /** El orden en que se marcan las colonias es el orden del recorrido. */
  function alternarColonia(id: string) {
    setF((x) => ({
      ...x,
      coloniaIds: x.coloniaIds.includes(id) ? x.coloniaIds.filter((c) => c !== id) : [...x.coloniaIds, id],
    }));
  }

  function alternarDia(d: number) {
    setF((x) => ({ ...x, days: x.days.includes(d) ? x.days.filter((y) => y !== d) : [...x.days, d].sort() }));
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const errs = validarRuta(f);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    const datos = {
      name: f.name.trim(),
      coloniaIds: f.coloniaIds,
      path: f.path,
      schedule: { days: f.days, startTime: f.startTime },
      updatedAt: serverTimestamp(),
    };
    try {
      if (editando) await updateDoc(doc(db, "routes", editando.id), datos);
      else await addDoc(collection(db, "routes"), { ...datos, truckId: null, active: true });
      editar(null);
    } catch (err) {
      setErrorGuardar(mensajeDeError(err));
    }
  }

  async function alternarActiva(r: Ruta) {
    try {
      await updateDoc(doc(db, "routes", r.id), { active: !r.active, updatedAt: serverTimestamp() });
    } catch (err) {
      setErrorGuardar(mensajeDeError(err));
    }
  }

  return (
    <section>
      <h2>Rutas</h2>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>Ruta</th><th>Colonias</th><th>Horario</th><th>Estado</th><th /></tr>
        </thead>
        <tbody>
          {rutas.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td>{r.coloniaIds.map(nombreColonia).join(", ")}</td>
              <td>{r.schedule.days.map((d) => DIAS[d - 1]).join(", ")} · {r.schedule.startTime}</td>
              <td>{r.active ? "Activa" : "Desactivada"}</td>
              <td className="acciones">
                <button className="secundario" onClick={() => editar(r)}>Editar</button>
                <button className="secundario" onClick={() => alternarActiva(r)}>{r.active ? "Desactivar" : "Activar"}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="tarjeta" onSubmit={guardar}>
        <h3>{editando ? `Editar ${editando.name}` : "Nueva ruta"}</h3>
        {editando && <p className="nota">Si la ruta tiene un recorrido activo, los cambios aplican desde el siguiente.</p>}
        <label>
          Nombre
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </label>
        {errores.name && <p className="error">{errores.name}</p>}

        <fieldset>
          <legend>Colonias (márcalas en el orden del recorrido)</legend>
          {colonias.filter((c) => c.active).map((c) => (
            <label key={c.id} className="opcion">
              <input type="checkbox" checked={f.coloniaIds.includes(c.id)} onChange={() => alternarColonia(c.id)} />
              {f.coloniaIds.includes(c.id) && <strong>{f.coloniaIds.indexOf(c.id) + 1}.</strong>} {c.name}
            </label>
          ))}
        </fieldset>
        {errores.coloniaIds && <p className="error">{errores.coloniaIds}</p>}

        <fieldset>
          <legend>Días de servicio</legend>
          {DIAS.map((nombre, i) => (
            <label key={nombre} className="opcion">
              <input type="checkbox" checked={f.days.includes(i + 1)} onChange={() => alternarDia(i + 1)} /> {nombre}
            </label>
          ))}
        </fieldset>
        {errores.days && <p className="error">{errores.days}</p>}

        <label>
          Hora aproximada de inicio
          <input type="time" value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} />
        </label>
        {errores.startTime && <p className="error">{errores.startTime}</p>}

        <p>Recorrido:</p>
        <MapaEditor
          modo="trazo"
          puntos={f.path}
          onCambio={(path) => setF({ ...f, path })}
          referencias={colonias.filter((c) => f.coloniaIds.includes(c.id))}
        />
        {errores.path && <p className="error">{errores.path}</p>}
        {errorGuardar && <p className="error" role="alert">{errorGuardar}</p>}
        <div className="acciones">
          <button type="submit">Guardar ruta</button>
          {editando && <button type="button" className="secundario" onClick={() => editar(null)}>Cancelar</button>}
        </div>
      </form>
    </section>
  );
}
