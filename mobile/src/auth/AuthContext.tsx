import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, cargarToken, guardarToken, onSesionVencida } from "../comun/api";
import type { Preferencias } from "../comun/types";
import { quitarPushDeEsteTelefono } from "../notificaciones/avisos";

interface Usuario {
  id: string;
  correo: string;
  rol: "ciudadano" | "admin";
  nombre?: string | null;
}

interface Sesion {
  usuario: Usuario | null;
  preferencias: Preferencias | null;
  iniciando: boolean;
  entrar: (correo: string, contrasena: string) => Promise<void>;
  registrar: (correo: string, contrasena: string, perfil?: { nombre: string; telefono: string }) => Promise<void>;
  salir: () => Promise<void>;
  guardarPreferencias: (cambios: Partial<Preferencias>) => Promise<void>;
  /** Vuelve a leer la sesión (p. ej. después de cambiar el nombre en el perfil). */
  recargarSesion: () => Promise<void>;
}

const Contexto = createContext<Sesion | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [preferencias, setPreferencias] = useState<Preferencias | null>(null);
  const [iniciando, setIniciando] = useState(true);

  const cargarYo = useCallback(async () => {
    const yo = await api<{ sesion: Usuario | null; preferencias?: Preferencias }>("/yo");
    setUsuario(yo.sesion);
    setPreferencias(yo.preferencias ?? null);
  }, []);

  // La sesión persiste entre aperturas de la app: el token vive en el almacenamiento seguro.
  useEffect(() => {
    onSesionVencida(() => {
      guardarToken(null);
      setUsuario(null);
    });
    (async () => {
      if (await cargarToken()) await cargarYo().catch(() => {});
      setIniciando(false);
    })();
  }, [cargarYo]);

  async function abrir(ruta: string, correo: string, contrasena: string, extra?: object) {
    const r = await api<Usuario & { token: string }>(ruta, {
      metodo: "POST",
      datos: { ...extra, correo: correo.trim(), contrasena },
    });
    await guardarToken(r.token);
    await cargarYo();
  }

  const sesion: Sesion = {
    usuario,
    preferencias,
    iniciando,
    entrar: (c, p) => abrir("/entrar", c, p),
    registrar: (c, p, perfil) => abrir("/registro", c, p, perfil),
    async salir() {
      const pushToken = await quitarPushDeEsteTelefono();
      await api("/salir", { metodo: "POST", datos: { pushToken } }).catch(() => {});
      await guardarToken(null);
      setUsuario(null);
      setPreferencias(null);
    },
    async guardarPreferencias(cambios) {
      const nuevas = { coloniaId: null, notificaciones: true, ...preferencias, ...cambios };
      await api("/preferencias", { metodo: "PUT", datos: nuevas });
      setPreferencias(nuevas);
    },
    recargarSesion: () => cargarYo().catch(() => {}),
  };

  return <Contexto.Provider value={sesion}>{children}</Contexto.Provider>;
}

export function useSesion(): Sesion {
  const s = useContext(Contexto);
  if (!s) throw new Error("useSesion fuera de AuthProvider");
  return s;
}
