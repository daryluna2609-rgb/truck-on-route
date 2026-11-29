import { BrowserRouter, Navigate, NavLink, Route, Routes } from "react-router-dom";
import { AdministradoresPage } from "./auth/AdministradoresPage";
import { AuthProvider, useSesion } from "./auth/AuthProvider";
import { LoginPage } from "./auth/LoginPage";
import { CamionesPage } from "./camiones/CamionesPage";
import { ColoniasPage } from "./colonias/ColoniasPage";
import { RecorridosPage } from "./recorridos/RecorridosPage";
import { RutasPage } from "./rutas/RutasPage";

function Panel() {
  const { usuario, esAdmin, cargando, salir } = useSesion();

  if (cargando) return <p className="centrado">Cargando…</p>;
  if (!usuario) return <LoginPage />;
  // Ocultar el panel es solo comodidad: las reglas y funciones rechazan a quien no es admin.
  if (!esAdmin) {
    return (
      <main className="login">
        <div className="tarjeta">
          <p>Tu cuenta ({usuario.email}) no tiene permisos de administrador.</p>
          <button onClick={salir}>Cerrar sesión</button>
        </div>
      </main>
    );
  }

  return (
    <BrowserRouter>
      <header>
        <strong>Truck on Rute</strong>
        <nav>
          <NavLink to="/recorridos">Recorridos</NavLink>
          <NavLink to="/rutas">Rutas</NavLink>
          <NavLink to="/colonias">Colonias</NavLink>
          <NavLink to="/camiones">Camiones</NavLink>
          <NavLink to="/administradores">Administradores</NavLink>
        </nav>
        <button className="secundario" onClick={salir}>Salir</button>
      </header>
      <main>
        <Routes>
          <Route path="/recorridos" element={<RecorridosPage />} />
          <Route path="/rutas" element={<RutasPage />} />
          <Route path="/colonias" element={<ColoniasPage />} />
          <Route path="/camiones" element={<CamionesPage />} />
          <Route path="/administradores" element={<AdministradoresPage />} />
          <Route path="*" element={<Navigate to="/recorridos" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Panel />
    </AuthProvider>
  );
}
