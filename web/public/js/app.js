// Panel de administración: acceso, menú lateral y navegación por #/...
// Los ciudadanos usan la app móvil; aquí solo entran administradores.
import * as admin from "./admin.js?v=4";
import { api, esc } from "./util.js";
import { escenaCarretera, ICONOS } from "./ilustraciones.js?v=3";

const ctx = {
  sesion: null,
  async recargarSesion() {
    try {
      ctx.sesion = (await api("/yo")).sesion;
    } catch {
      // Sin conexión: se conserva la sesión que ya se conocía.
    }
    pintarMenu();
  },
  ir(hash) {
    if (location.hash === hash) mostrar();
    else location.hash = hash;
  },
};

// [patrón, vista, ícono, texto del menú]
const RUTAS = [
  [/^#\/$/, admin.panel, ICONOS.panel, "Panel", "#/"],
  [/^#\/recorridos$/, admin.recorridos, ICONOS.recorridos, "Recorridos", "#/recorridos"],
  [/^#\/rutas$/, admin.rutas, ICONOS.rutas, "Rutas", "#/rutas"],
  [/^#\/colonias$/, admin.colonias, ICONOS.colonias, "Colonias", "#/colonias"],
  [/^#\/camiones$/, admin.camiones, ICONOS.camiones, "Camiones", "#/camiones"],
  [/^#\/administradores$/, admin.administradores, ICONOS.administradores, "Administradores", "#/administradores"],
];

const esAdmin = () => ctx.sesion?.rol === "admin";

function pintarMenu() {
  const lateral = document.getElementById("lateral");
  lateral.hidden = !esAdmin();
  document.getElementById("barra").hidden = !esAdmin();
  if (!esAdmin()) return;
  document.getElementById("avatar").textContent = (ctx.sesion.correo?.[0] ?? "A").toUpperCase();
  document.getElementById("menu").innerHTML = RUTAS.map(
    ([, , ico, txt, href]) => `<a href="${href}"><span class="ico">${ico}</span>${txt}</a>`,
  ).join("");
  document.getElementById("cuenta").innerHTML = `<div class="correo">${ICONOS.usuario}<span>${esc(ctx.sesion.correo)}</span></div>
    <button class="salir" id="salir">${ICONOS.salir}Cerrar sesión</button>`;
  document.getElementById("salir").onclick = salir;
  marcarActivo();
}

async function salir() {
  await api("/salir", { metodo: "POST" }).catch(() => {});
  ctx.sesion = null;
  pintarMenu();
  ctx.ir("#/");
}

function marcarActivo() {
  const actual = location.hash || "#/";
  document.querySelectorAll("#menu a").forEach((a) => a.classList.toggle("activo", a.getAttribute("href") === actual));
}

export function aviso(texto) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = texto;
  document.getElementById("toasts").append(t);
  setTimeout(() => t.remove(), 3500);
}

function cerrarMenuMovil() {
  document.getElementById("lateral").classList.remove("abierto");
  document.getElementById("menu-boton").setAttribute("aria-expanded", "false");
}

// ---------- Acceso ----------

function acceso(vista) {
  vista.innerHTML = `
    <div class="acceso">
      <div class="acceso-arte">
        <span class="logo">🚛</span>
        <h1>Truck on Route</h1>
        <p>Panel de administración del servicio de recolección de basura de Huauchinango.</p>
        <ul class="acceso-lista">
          <li><span class="burbuja-ico">${ICONOS.pin}</span>Rutas, colonias y horarios</li>
          <li><span class="burbuja-ico">${ICONOS.reloj}</span>Camiones y recorridos en tiempo real</li>
          <li><span class="burbuja-ico">${ICONOS.campana}</span>Avisos automáticos a los vecinos</li>
        </ul>
        ${escenaCarretera()}
      </div>
      <div class="acceso-forma">
        <div class="acceso-caja">
          <h2>Iniciar sesión</h2>
          <span class="subrayado" aria-hidden="true"></span>
          <p class="suave">Solo para administradores. Los vecinos usan la app móvil.</p>
          <form novalidate>
            <label><span class="etiqueta-ico">${ICONOS.correo}Correo electrónico</span>
              <input type="email" name="correo" autocomplete="email" placeholder="admin@truckonrute.test" required /></label>
            <label><span class="etiqueta-ico">${ICONOS.candado}Contraseña</span>
              <input type="password" name="contrasena" autocomplete="current-password" placeholder="••••••••••" required /></label>
            <p class="error" role="alert" hidden></p>
            <button type="submit" class="entrar">Entrar ${ICONOS.flecha}</button>
          </form>
          <p class="seguro">${ICONOS.escudo}Sistema seguro</p>
        </div>
      </div>
    </div>`;
  const form = vista.querySelector("form");
  const error = vista.querySelector(".error");
  const fallar = (texto) => {
    error.textContent = texto;
    error.hidden = false;
    form.querySelector("button").disabled = false;
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    error.hidden = true;
    const datos = Object.fromEntries(new FormData(form));
    if (!datos.correo || !datos.contrasena) return fallar("Escribe tu correo y tu contraseña.");
    form.querySelector("button").disabled = true;
    try {
      const cuenta = await api("/entrar", { metodo: "POST", datos });
      if (cuenta.rol !== "admin") {
        await api("/salir", { metodo: "POST" }).catch(() => {});
        return fallar("Esta cuenta no es de administrador. Los vecinos usan la app móvil.");
      }
      await ctx.recargarSesion();
      ctx.ir("#/");
    } catch (err) {
      fallar(err.message);
    }
  });
}

// ---------- Navegación ----------

let limpiar = null;

async function mostrar() {
  limpiar?.();
  limpiar = null;
  cerrarMenuMovil();
  const hash = location.hash || "#/";
  // Cada vista recibe un contenedor nuevo para que sus eventos no se acumulen.
  const vista = document.createElement("div");
  document.getElementById("vista").replaceChildren(vista);
  // La pantalla de acceso ocupa todo el ancho, sin el margen del contenido.
  document.getElementById("vista").style.cssText = esAdmin() ? "" : "max-width:none;padding:0";
  marcarActivo();

  if (!esAdmin()) return acceso(vista);

  for (const [patron, fn] of RUTAS) {
    if (!patron.test(hash)) continue;
    const salida = await fn(vista, ctx);
    if (typeof salida === "function") limpiar = salida;
    document.getElementById("vista").focus({ preventScroll: true });
    return;
  }
  vista.innerHTML = '<div class="tarjeta"><p>No encontramos esta página.</p><a class="boton" href="#/">Ir al panel</a></div>';
}

// ---------- Arranque ----------

document.getElementById("menu-boton").innerHTML = ICONOS.menu;
document.getElementById("campana").innerHTML = ICONOS.campana;
document.getElementById("menu-boton").addEventListener("click", (e) => {
  // En celular abre el menú desplegable; en escritorio oculta o muestra la barra lateral.
  const movil = matchMedia("(max-width: 860px)").matches;
  const abierto = movil
    ? document.getElementById("lateral").classList.toggle("abierto")
    : !document.getElementById("marco").classList.toggle("colapsado");
  e.currentTarget.setAttribute("aria-expanded", String(abierto));
});
document.getElementById("campana").addEventListener("click", () => aviso("No tienes notificaciones nuevas."));
window.addEventListener("hashchange", mostrar);
await ctx.recargarSesion();
await mostrar();
