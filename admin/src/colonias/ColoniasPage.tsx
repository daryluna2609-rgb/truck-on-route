import { addDoc, collection, doc, orderBy, query, updateDoc } from "firebase/firestore";
import { useMemo, useState, type FormEvent } from "react";
import { mensajeDeError } from "../comun/errores";
import { db } from "../comun/firebase";
import { MapaEditor } from "../comun/MapaEditor";
import type { Colonia, LatLng } from "../comun/types";
import { useColeccion } from "../comun/useColeccion";
import { validarColonia, type Errores } from "../comun/validacion";

export function ColoniasPage() {
  const q = useMemo(() => query(collection(db, "colonias"), orderBy("name")), []);
  const { datos: colonias, error } = useColeccion<Colonia>(q);

  const [editando, setEditando] = useState<Colonia | null>(null);
  const [nombre, setNombre] = useState("");
  const [punto, setPunto] = useState<LatLng | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  function editar(c: Colonia | null) {
    setEditando(c);
    setNombre(c?.name ?? "");
    setPunto(c?.location ?? null);
    setErrores({});
    setErrorGuardar(null);
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const otros = colonias.filter((c) => c.id !== editando?.id).map((c) => c.name);
    const errs = validarColonia({ name: nombre, location: punto }, otros);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    try {
      const datos = { name: nombre.trim(), location: punto };
      if (editando) await updateDoc(doc(db, "colonias", editando.id), datos);
      else await addDoc(collection(db, "colonias"), { ...datos, active: true });
      editar(null);
    } catch (err) {
      setErrorGuardar(mensajeDeError(err));
    }
  }

  async function alternar(c: Colonia) {
    try {
      await updateDoc(doc(db, "colonias", c.id), { active: !c.active });
    } catch (err) {
      setErrorGuardar(mensajeDeError(err));
    }
  }

  return (
    <section>
      <h2>Colonias</h2>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>Nombre</th><th>Estado</th><th /></tr>
        </thead>
        <tbody>
          {colonias.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{c.active ? "Activa" : "Desactivada"}</td>
              <td className="acciones">
                <button className="secundario" onClick={() => editar(c)}>Editar</button>
                <button className="secundario" onClick={() => alternar(c)}>{c.active ? "Desactivar" : "Activar"}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="tarjeta" onSubmit={guardar}>
        <h3>{editando ? `Editar ${editando.name}` : "Nueva colonia"}</h3>
        <label>
          Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        {errores.name && <p className="error">{errores.name}</p>}
        <p>Punto de referencia (clic en el mapa):</p>
        <MapaEditor modo="punto" puntos={punto ? [punto] : []} onCambio={(p) => setPunto(p[0] ?? null)} />
        {errores.location && <p className="error">{errores.location}</p>}
        {errorGuardar && <p className="error" role="alert">{errorGuardar}</p>}
        <div className="acciones">
          <button type="submit">Guardar</button>
          {editando && <button type="button" className="secundario" onClick={() => editar(null)}>Cancelar</button>}
        </div>
      </form>
    </section>
  );
}
