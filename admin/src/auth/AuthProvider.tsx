import { onIdTokenChanged, signOut, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { auth } from "../comun/firebase";

interface Sesion {
  usuario: User | null;
  esAdmin: boolean;
  cargando: boolean;
  salir: () => Promise<void>;
}

const Contexto = createContext<Sesion | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(
    () =>
      onIdTokenChanged(auth, async (u) => {
        // El claim solo sirve para mostrar u ocultar el panel; las reglas y funciones lo validan.
        const claims = u ? (await u.getIdTokenResult()).claims : {};
        setUsuario(u);
        setEsAdmin(claims.admin === true);
        setCargando(false);
      }),
    [],
  );

  return (
    <Contexto.Provider value={{ usuario, esAdmin, cargando, salir: () => signOut(auth) }}>
      {children}
    </Contexto.Provider>
  );
}

export function useSesion(): Sesion {
  const s = useContext(Contexto);
  if (!s) throw new Error("useSesion fuera de AuthProvider");
  return s;
}
