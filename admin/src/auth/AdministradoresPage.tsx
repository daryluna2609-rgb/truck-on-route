import { useState, type FormEvent } from "react";
import { mensajeDeError } from "../comun/errores";
import { callables } from "../comun/firebase";

export function AdministradoresPage() {
  const [correo, setCorreo] = useState("");
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  async function cambiar(admin: boolean, e?: FormEvent) {
    e?.preventDefault();
    setMensaje(null);
    try {
      await callables.setAdminRole({ email: correo.trim(), admin });
      setMensaje({
        ok: true,
        texto: admin
          ? `${correo} ahora es administrador. Debe cerrar sesión y volver a entrar.`
          : `${correo} ya no es administrador.`,
      });
    } catch (err) {
      setMensaje({ ok: false, texto: mensajeDeError(err) });
    }
  }

  return (
    <section>
      <h2>Administradores</h2>
      <p>La persona debe tener una cuenta creada antes de darle el rol.</p>
      <form className="tarjeta" onSubmit={(e) => cambiar(true, e)}>
        <label>
          Correo de la cuenta
          <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
        </label>
        <div className="acciones">
          <button type="submit">Dar rol de administrador</button>
          <button type="button" className="secundario" onClick={() => cambiar(false)} disabled={!correo}>
            Quitar rol
          </button>
        </div>
        {mensaje && <p className={mensaje.ok ? "exito" : "error"} role="status">{mensaje.texto}</p>}
      </form>
    </section>
  );
}
