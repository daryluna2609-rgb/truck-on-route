// Panel de administración. El servidor valida el rol en cada llamada; aquí solo se arma la vista.
import { api, crearMapa, DIAS_CORTOS, esc, fechaLarga, horaCorta, ICONO_CAMION, MAX_ANTIGUEDAD_MS, mensajeError, textoHorario, trazoRuta } from "./util.js";
import { escenaBienvenida, escenaSinCamiones, ICONOS, tendencia } from "./ilustraciones.js?v=2";

function avisar(form, texto, esError = false) {
  const p = form.querySelector(esError ? ".error" : ".ok");
  form.querySelectorAll(".ok,.error").forEach((x) => (x.hidden = true));
  p.textContent = texto;
  p.hidden = false;
}
const mensajes = '<p role="status" class="ok" hidden></p><p role="alert" class="error" hidden></p>';

// ---------- Panel general ----------

// [clave, ícono, texto, color del ícono, color de la línea]
const KPIS = [
  ["enRecorrido", "🚛", "Camiones en recorrido", "verde", "#2fbf5b"],
  ["camiones", "🔧", "Camiones activos", "morado", "#8b6cf0"],
  ["rutas", "🗺️", "Rutas", "verde", "#2fbf5b"],
  ["colonias", "🏠", "Colonias", "ambar", "#f5a623"],
  ["ciudadanos", "👥", "Vecinos registrados", "morado", "#8b6cf0"],
  ["conAvisos", "🔔", "Con avisos activos", "rojo", "#f0564a"],
  ["recorridosHoy", "📅", "Recorridos hoy", "azul", "#3b8cf0"],
  ["avisosHoy", "✉️", "Avisos enviados hoy", "verde", "#2fbf5b"],
];

export async function panel(vista) {
  vista.innerHTML = `<section class="bienvenida">
      <div class="bienvenida-texto">
        <h1>¡Bienvenido! <span class="saludo" aria-hidden="true">👋</span></h1>
        <p>Panel de administración del servicio de recolección de basura.</p>
        <span class="subrayado" aria-hidden="true"></span>
      </div>
      ${escenaBienvenida()}
      <a class="boton iniciar" href="#/recorridos">${ICONOS.mas}Iniciar un recorrido</a>
    </section>
    <p class="error" role="alert" hidden></p>
    <div class="kpis" id="kpis"></div>
    <div class="panel-inferior">
      <div class="tarjeta compacta">
        <div class="tarjeta-cabeza"><h2><span class="pin-verde">${ICONOS.pin}</span>Mapa de rutas</h2>
          <a class="pildora" href="#/rutas">Ver mapa ${ICONOS.flecha}</a></div>
        <div class="mapa panel-mapa" id="mapa"></div>
      </div>
      <div class="tarjeta compacta">
        <div class="tarjeta-cabeza"><h2><span class="punto-vivo"></span>Camiones en vivo</h2>
          <a class="enlace-icono" href="#/recorridos" aria-label="Ver recorridos">${ICONOS.derecha}</a></div>
        <div id="vivos"></div>
      </div>
    </div>`;
  const error = vista.querySelector(".error");
  const mapa = crearMapa(vista.querySelector("#mapa"), { zoom: 14 });
  const capa = L.layerGroup().addTo(mapa);
  let encuadrado = false;

  async function pintar() {
    try {
      const [r, vivo] = await Promise.all([api("/admin/resumen"), api("/admin/en-vivo")]);
      error.hidden = true;
      vista.querySelector("#kpis").innerHTML = KPIS.map(([k, ico, txt, color, linea]) => `<div class="kpi">
          <span class="ico ${color}" aria-hidden="true">${ico}</span>
          <div class="kpi-texto"><div class="valor">${r[k] ?? 0}</div><div class="etiqueta">${txt}</div></div>
          ${tendencia(linea)}</div>`).join("");

      capa.clearLayers();
      const limites = [];
      for (const ruta of vivo.rutas) {
        if (ruta.trazo.length < 2) continue;
        const linea = trazoRuta(ruta.trazo).bindTooltip(esc(ruta.nombre)).addTo(capa);
        limites.push(linea.getBounds());
      }
      for (const c of vivo.camiones) {
        if (c.ubicacion) {
          L.marker([c.ubicacion.lat, c.ubicacion.lng], { icon: ICONO_CAMION }).bindTooltip(esc(c.camion.nombre)).addTo(capa);
        }
      }
      if (!encuadrado && limites.length) {
        mapa.fitBounds(limites.reduce((a, b) => a.extend(b)), { padding: [20, 20] });
        encuadrado = true;
      }

      const nombreRuta = (id) => vivo.rutas.find((x) => x.id === id)?.nombre ?? "";
      vista.querySelector("#vivos").innerHTML = vivo.camiones.length === 0
        ? `<div class="vacio">${escenaSinCamiones()}<p>Ningún camión<br>activo en este momento.</p></div>`
        : vivo.camiones.map((c) => {
          const etas = Object.values(c.etas ?? {});
          const avance = etas.length ? Math.round((etas.filter((e) => e.passed).length / etas.length) * 100) : 0;
          const reciente = c.ubicacion && Date.now() - new Date(c.ubicacion.registrada).getTime() <= MAX_ANTIGUEDAD_MS;
          return `<div class="camion-vivo"><span class="ico">🚛</span><div style="flex:1">
              <strong>${esc(c.camion.nombre)}</strong> <span class="pastilla ${reciente ? "verde" : "ambar"}">${reciente ? "Con señal" : "Sin señal"}</span>
              <div class="suave">${esc(nombreRuta(c.rutaId))} · desde ${horaCorta(c.inicio)}</div>
              <div class="progreso" title="${avance}% de las colonias"><div style="width:${avance}%"></div></div></div></div>`;
        }).join("");
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  }

  await pintar();
  const t = setInterval(pintar, 10_000);
  return () => {
    clearInterval(t);
    mapa.remove();
  };
}

// ---------- Recorridos y estado operativo ----------

function estadoOperativo(c) {
  if (!c.activo) return ["Desactivado", "roja"];
  if (c.recorridoActivo) {
    const reciente = c.ultimaUbicacion && Date.now() - new Date(c.ultimaUbicacion).getTime() <= MAX_ANTIGUEDAD_MS;
    return reciente ? ["En recorrido", "verde"] : ["En recorrido · sin señal", "ambar"];
  }
  return c.rutaId ? ["Disponible", ""] : ["Sin ruta asignada", "ambar"];
}

export async function recorridos(vista) {
  vista.innerHTML = `<h1>Recorridos</h1>
    <div class="tarjeta"><h2>Estado de los camiones</h2><p class="error" role="alert" hidden></p><div class="tabla" id="camiones"></div></div>
    <div class="tarjeta"><h2>Últimos recorridos</h2><div class="tabla" id="historial"></div></div>`;
  const error = vista.querySelector(".error");

  async function pintar() {
    try {
      const [cs, rs] = await Promise.all([api("/admin/camiones"), api("/admin/recorridos")]);
      vista.querySelector("#camiones").innerHTML = cs.length === 0
        ? '<p>No hay camiones. <a href="#/camiones">Registra uno</a>.</p>'
        : `<table><thead><tr><th>Camión</th><th>Ruta</th><th>Estado</th><th>Última ubicación</th><th></th></tr></thead><tbody>
          ${cs.map((c) => {
            const [txt, color] = estadoOperativo(c);
            return `<tr><td><strong>${esc(c.nombre)}</strong><br><span class="suave">${esc(c.placas)}</span></td>
              <td>${c.ruta ? esc(c.ruta) : '<span class="suave">—</span>'}</td>
              <td><span class="pastilla ${color}">${txt}</span></td>
              <td>${c.ultimaUbicacion ? horaCorta(c.ultimaUbicacion) : "—"}</td>
              <td>${c.recorridoActivo
                ? `<button class="peligro chico" data-fin="${esc(c.recorridoActivo)}">Finalizar</button>`
                : `<button class="chico" data-inicio="${esc(c.id)}" ${!c.activo || !c.rutaId ? "disabled" : ""}>Iniciar recorrido</button>`}</td></tr>`;
          }).join("")}</tbody></table>`;
      vista.querySelector("#historial").innerHTML = rs.length === 0
        ? "<p>Aún no hay recorridos.</p>"
        : `<table><thead><tr><th>Inicio</th><th>Ruta</th><th>Camión</th><th>Estado</th><th>Ubicaciones</th></tr></thead><tbody>
          ${rs.map((r) => `<tr><td>${fechaLarga(r.inicio)}</td><td>${esc(r.ruta)}</td><td>${esc(r.camion)}</td>
            <td>${r.estado === "active" ? '<span class="pastilla verde">En curso</span>' : `Terminado${r.motivo === "auto" ? " (automático)" : ""}`}</td>
            <td>${r.ubicaciones}</td></tr>`).join("")}</tbody></table>`;
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  }

  vista.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-inicio],button[data-fin]");
    if (!b) return;
    if (b.dataset.fin && !confirm("¿Finalizar este recorrido?")) return;
    b.disabled = true;
    error.hidden = true;
    try {
      if (b.dataset.inicio) await api("/admin/recorridos", { metodo: "POST", datos: { camionId: b.dataset.inicio } });
      else await api(`/admin/recorridos/${b.dataset.fin}/finalizar`, { metodo: "POST" });
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
    await pintar();
  });

  await pintar();
  const t = setInterval(pintar, 10_000);
  return () => clearInterval(t);
}

// ---------- Colonias ----------

export async function colonias(vista) {
  vista.innerHTML = `<h1>Colonias</h1><div class="dos-columnas">
    <div class="tarjeta"><div class="tabla" id="lista"></div></div>
    <div class="tarjeta"><h2 id="titulo">Nueva colonia</h2>
      <form>
        <label>Nombre <input type="text" name="nombre" maxlength="80" required /></label>
        <p class="suave">Haz clic en el mapa para marcar el centro de la colonia.</p>
        <div class="mapa chico" id="mapa"></div>
        <label class="casilla"><input type="checkbox" name="activa" checked /> Activa</label>
        ${mensajes}
        <div class="fila" style="margin-top:12px"><button type="submit">Guardar</button>
          <button type="button" class="secundario" id="nueva">Nueva</button></div>
      </form></div></div>`;
  const form = vista.querySelector("form");
  const mapa = crearMapa(vista.querySelector("#mapa"));
  let punto = null;
  let marcador = null;
  let editando = null;
  let lista = [];

  const ponerPunto = (p) => {
    punto = p;
    marcador?.remove();
    marcador = p ? L.marker([p.lat, p.lng]).addTo(mapa) : null;
  };
  mapa.on("click", (e) => ponerPunto({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }));

  function editar(c) {
    editando = c?.id ?? null;
    vista.querySelector("#titulo").textContent = c ? `Editar: ${c.nombre}` : "Nueva colonia";
    form.nombre.value = c?.nombre ?? "";
    form.activa.checked = c?.activa ?? true;
    ponerPunto(c ? { lat: c.lat, lng: c.lng } : null);
    if (c) mapa.setView([c.lat, c.lng], 16);
  }

  async function pintar() {
    lista = await api("/admin/colonias");
    vista.querySelector("#lista").innerHTML = lista.length === 0 ? "<p>No hay colonias.</p>" : `<table><thead><tr><th>Nombre</th><th>Estado</th><th></th></tr></thead><tbody>
      ${lista.map((c) => `<tr><td>${esc(c.nombre)}</td><td>${c.activa ? '<span class="pastilla verde">Activa</span>' : '<span class="pastilla">Inactiva</span>'}</td>
        <td><button class="secundario chico" data-id="${esc(c.id)}">Editar</button></td></tr>`).join("")}</tbody></table>`;
  }

  vista.querySelector("#lista").addEventListener("click", (e) => {
    const id = e.target.closest("button[data-id]")?.dataset.id;
    if (id) editar(lista.find((c) => c.id === id));
  });
  vista.querySelector("#nueva").addEventListener("click", () => editar(null));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const datos = { nombre: form.nombre.value, activa: form.activa.checked, ...(punto ?? {}) };
      await api(editando ? `/admin/colonias/${editando}` : "/admin/colonias", { metodo: editando ? "PUT" : "POST", datos });
      avisar(form, "Colonia guardada.");
      editar(null);
      await pintar();
    } catch (err) {
      avisar(form, err.message, true);
    }
  });

  try {
    await pintar();
  } catch (err) {
    mensajeError(vista.querySelector("#lista"), err);
  }
  return () => mapa.remove();
}

// ---------- Rutas ----------

export async function rutas(vista) {
  vista.innerHTML = `<h1>Rutas</h1>
    <div class="tarjeta"><div class="tabla" id="lista"></div></div>
    <div class="tarjeta"><h2 id="titulo">Nueva ruta</h2>
      <form><div class="dos-columnas">
        <div>
          <p class="suave">Haz clic en el mapa, en orden, para dibujar el recorrido del camión.</p>
          <div class="mapa" id="mapa"></div>
          <div class="fila"><button type="button" class="secundario chico" id="deshacer">Quitar último punto</button>
            <button type="button" class="secundario chico" id="borrar">Borrar trazo</button>
            <span class="suave" id="puntos"></span></div>
        </div>
        <div>
          <label>Nombre <input type="text" name="nombre" maxlength="80" required /></label>
          <fieldset><legend>Días de recolección</legend><div class="fila">
            ${[1, 2, 3, 4, 5, 6, 7].map((d) => `<label class="casilla"><input type="checkbox" name="dia" value="${d}" /> ${DIAS_CORTOS[d]}</label>`).join("")}
          </div></fieldset>
          <label>Hora de inicio <input type="time" name="hora" value="07:00" required /></label>
          <fieldset><legend>Colonias (en el orden en que pasa el camión)</legend><div id="colonias"></div></fieldset>
          <label class="casilla"><input type="checkbox" name="activa" checked /> Activa (visible para los ciudadanos)</label>
          ${mensajes}
          <div class="fila" style="margin-top:12px"><button type="submit">Guardar ruta</button>
            <button type="button" class="secundario" id="nueva">Nueva</button></div>
        </div>
      </div></form></div>`;
  const form = vista.querySelector("form");
  const mapa = crearMapa(vista.querySelector("#mapa"));
  const capaColonias = L.layerGroup().addTo(mapa);
  let trazo = [];
  let orden = [];
  let linea = null;
  let editando = null;
  let lista = [];
  let todasColonias = [];

  function pintarTrazo() {
    linea?.remove();
    linea = trazoRuta(trazo).addTo(mapa);
    vista.querySelector("#puntos").textContent = `${trazo.length} puntos`;
  }
  mapa.on("click", (e) => {
    trazo.push({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) });
    pintarTrazo();
  });
  vista.querySelector("#deshacer").addEventListener("click", () => { trazo.pop(); pintarTrazo(); });
  vista.querySelector("#borrar").addEventListener("click", () => { trazo = []; pintarTrazo(); });

  function pintarColonias() {
    const caja = vista.querySelector("#colonias");
    caja.innerHTML = todasColonias.length === 0
      ? '<p>Primero <a href="#/colonias">registra colonias</a>.</p>'
      : todasColonias.map((c) => {
          const i = orden.indexOf(c.id);
          return `<label class="casilla" style="margin:4px 0"><input type="checkbox" value="${esc(c.id)}" ${i >= 0 ? "checked" : ""} />
            ${i >= 0 ? `<strong>${i + 1}.</strong>` : ""} ${esc(c.nombre)}${c.activa ? "" : ' <span class="suave">(inactiva)</span>'}</label>`;
        }).join("");
    capaColonias.clearLayers();
    todasColonias.forEach((c) =>
      L.circleMarker([c.lat, c.lng], { radius: 7, color: orden.includes(c.id) ? "#b71c1c" : "#777", fillOpacity: 0.9 })
        .bindTooltip(esc(c.nombre)).addTo(capaColonias));
  }
  vista.querySelector("#colonias").addEventListener("change", (e) => {
    const id = e.target.value;
    orden = e.target.checked ? [...orden, id] : orden.filter((x) => x !== id);
    pintarColonias();
  });

  function editar(r) {
    editando = r?.id ?? null;
    vista.querySelector("#titulo").textContent = r ? `Editar: ${r.nombre}` : "Nueva ruta";
    form.nombre.value = r?.nombre ?? "";
    form.hora.value = r?.horaInicio ?? "07:00";
    form.activa.checked = r?.activa ?? true;
    form.querySelectorAll('input[name="dia"]').forEach((x) => (x.checked = r?.dias.includes(+x.value) ?? false));
    orden = r?.colonias.map((c) => c.id) ?? [];
    trazo = r ? [...r.trazo] : [];
    pintarTrazo();
    pintarColonias();
    if (trazo.length >= 2) mapa.fitBounds(linea.getBounds(), { padding: [30, 30] });
    if (r) form.scrollIntoView({ behavior: "smooth" });
  }

  async function pintar() {
    [lista, todasColonias] = await Promise.all([api("/admin/rutas"), api("/admin/colonias")]);
    vista.querySelector("#lista").innerHTML = lista.length === 0 ? "<p>No hay rutas.</p>" : `<table><thead><tr><th>Ruta</th><th>Horario</th><th>Camión</th><th>Colonias</th><th>Estado</th><th></th></tr></thead><tbody>
      ${lista.map((r) => `<tr><td><strong>${esc(r.nombre)}</strong></td><td>${esc(textoHorario(r.dias, r.horaInicio))}</td>
        <td>${r.camion ? esc(r.camion.nombre) : '<span class="suave">—</span>'}</td><td>${r.colonias.length}</td>
        <td>${r.activa ? '<span class="pastilla verde">Activa</span>' : '<span class="pastilla">Inactiva</span>'}</td>
        <td class="fila"><button class="secundario chico" data-id="${esc(r.id)}">Editar</button>
          <button class="secundario chico" data-estado="${esc(r.id)}">${r.activa ? "Desactivar" : "Activar"}</button>
          <button class="peligro chico" data-eliminar="${esc(r.id)}">Eliminar</button></td></tr>`).join("")}</tbody></table>`;
    pintarColonias();
  }

  vista.querySelector("#lista").addEventListener("click", async (e) => {
    const id = e.target.closest("button[data-id]")?.dataset.id;
    if (id) return editar(lista.find((r) => r.id === id));
    const be = e.target.closest("button[data-estado]");
    if (be) {
      const r = lista.find((x) => x.id === be.dataset.estado);
      if (r.activa && !confirm(`¿Desactivar la ruta "${r.nombre}"? Dejará de verse en la app de los vecinos hasta que la actives de nuevo.`)) return;
      be.disabled = true;
      try {
        await api(`/admin/rutas/${r.id}/estado`, { metodo: "PUT", datos: { activa: !r.activa } });
        await pintar();
        if (editando === r.id) form.activa.checked = !r.activa;
      } catch (err) {
        alert(err.message);
        be.disabled = false;
      }
      return;
    }
    const b = e.target.closest("button[data-eliminar]");
    if (!b) return;
    const r = lista.find((x) => x.id === b.dataset.eliminar);
    const aviso = r.camion ? `

${r.camion.nombre} se quedará sin ruta asignada.` : "";
    if (!confirm(`¿Eliminar la ruta "${r.nombre}"? Esta acción no se puede deshacer.${aviso}`)) return;
    b.disabled = true;
    try {
      await api(`/admin/rutas/${r.id}`, { metodo: "DELETE" });
      if (editando === r.id) editar(null);
      avisar(form, `Ruta "${r.nombre}" eliminada.`);
      await pintar();
    } catch (err) {
      alert(err.message);
      b.disabled = false;
    }
  });
  vista.querySelector("#nueva").addEventListener("click", () => editar(null));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = {
      nombre: form.nombre.value,
      horaInicio: form.hora.value,
      dias: [...form.querySelectorAll('input[name="dia"]:checked')].map((x) => +x.value),
      coloniaIds: orden,
      trazo,
      activa: form.activa.checked,
    };
    try {
      await api(editando ? `/admin/rutas/${editando}` : "/admin/rutas", { metodo: editando ? "PUT" : "POST", datos });
      avisar(form, "Ruta guardada.");
      editar(null);
      await pintar();
    } catch (err) {
      avisar(form, err.message, true);
    }
  });

  try {
    await pintar();
    pintarTrazo();
  } catch (err) {
    mensajeError(vista.querySelector("#lista"), err);
  }
  return () => mapa.remove();
}

// ---------- Camiones ----------

function mostrarToken(caja, nombre, token) {
  caja.innerHTML = `<div class="tarjeta" style="border-color:var(--primario)">
    <h2>Token del GPS de ${esc(nombre)}</h2>
    <p>Configúralo en el dispositivo del camión. <strong>Solo se muestra esta vez</strong>; si se pierde, genera uno nuevo.</p>
    <p class="token">${esc(token)}</p>
    <p class="suave">El dispositivo envía <code>POST /api/gps/ubicacion</code> con el encabezado <code>Authorization: Bearer &lt;token&gt;</code>.</p></div>`;
}

export async function camiones(vista) {
  vista.innerHTML = `<h1>Camiones</h1><div id="token"></div>
    <div class="tarjeta"><p class="error" role="alert" hidden></p><div class="tabla" id="lista"></div></div>
    <div class="tarjeta" style="max-width:520px"><h2>Registrar camión</h2>
      <form><label>Nombre <input type="text" name="nombre" maxlength="40" placeholder="Camión 2" required /></label>
        <label>Placas <input type="text" name="placas" maxlength="40" required /></label>${mensajes}
        <button type="submit">Registrar</button></form></div>`;
  const form = vista.querySelector("form");
  const caja = vista.querySelector("#lista");
  const error = vista.querySelector(".error");
  let rutasLista = [];
  let lista = [];

  async function pintar() {
    [lista, rutasLista] = await Promise.all([api("/admin/camiones"), api("/admin/rutas")]);
    caja.innerHTML = lista.length === 0 ? "<p>No hay camiones registrados.</p>" : `<table><thead><tr><th>Nombre</th><th>Placas</th><th>Ruta asignada</th><th>Activo</th><th></th></tr></thead><tbody>
      ${lista.map((c) => `<tr data-id="${esc(c.id)}">
        <td><input type="text" name="nombre" value="${esc(c.nombre)}" maxlength="40" /></td>
        <td><input type="text" name="placas" value="${esc(c.placas)}" maxlength="40" /></td>
        <td><select name="rutaId" ${c.recorridoActivo ? "disabled" : ""}><option value="">— Sin ruta —</option>
          ${rutasLista.map((r) => `<option value="${esc(r.id)}" ${r.id === c.rutaId ? "selected" : ""}>${esc(r.nombre)}</option>`).join("")}</select></td>
        <td><input type="checkbox" name="activo" ${c.activo ? "checked" : ""} ${c.recorridoActivo ? "disabled" : ""} aria-label="Activo" style="width:22px;height:22px" /></td>
        <td class="fila"><button class="chico" data-accion="guardar">Guardar</button>
          <button class="secundario chico" data-accion="token">Nuevo token</button></td></tr>`).join("")}</tbody></table>`;
  }

  caja.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-accion]");
    if (!b) return;
    const tr = b.closest("tr");
    const c = lista.find((x) => x.id === tr.dataset.id);
    error.hidden = true;
    try {
      if (b.dataset.accion === "token") {
        if (!confirm(`El token actual de ${c.nombre} dejará de funcionar. ¿Continuar?`)) return;
        const { token } = await api(`/admin/camiones/${c.id}/token`, { metodo: "POST" });
        mostrarToken(vista.querySelector("#token"), c.nombre, token);
      } else {
        await api(`/admin/camiones/${c.id}`, {
          metodo: "PUT",
          datos: {
            nombre: tr.querySelector('[name="nombre"]').value,
            placas: tr.querySelector('[name="placas"]').value,
            rutaId: tr.querySelector('[name="rutaId"]').value || null,
            activo: tr.querySelector('[name="activo"]').checked,
          },
        });
        await pintar();
      }
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const nombre = form.nombre.value;
      const { token } = await api("/admin/camiones", { metodo: "POST", datos: { nombre, placas: form.placas.value } });
      mostrarToken(vista.querySelector("#token"), nombre, token);
      form.reset();
      avisar(form, "Camión registrado. Ahora asígnale una ruta.");
      await pintar();
    } catch (err) {
      avisar(form, err.message, true);
    }
  });

  try {
    await pintar();
  } catch (err) {
    mensajeError(caja, err);
  }
}

// ---------- Administradores ----------

export async function administradores(vista, ctx) {
  vista.innerHTML = `<h1>Administradores</h1>
    <div class="tarjeta"><div class="tabla" id="lista"></div></div>
    <div class="tarjeta" style="max-width:520px"><h2>Dar permisos de administrador</h2>
      <p class="suave">La persona primero debe crear su cuenta en esta página.</p>
      <form><label>Correo <input type="email" name="correo" required /></label>${mensajes}
        <button type="submit">Hacer administrador</button></form></div>`;
  const form = vista.querySelector("form");
  const caja = vista.querySelector("#lista");

  async function pintar() {
    const as = await api("/admin/administradores");
    caja.innerHTML = `<table><thead><tr><th>Correo</th><th></th></tr></thead><tbody>
      ${as.map((a) => `<tr><td>${esc(a.correo)}</td><td>${a.correo === ctx.sesion.correo ? '<span class="suave">Tú</span>'
        : `<button class="peligro chico" data-correo="${esc(a.correo)}">Quitar permisos</button>`}</td></tr>`).join("")}</tbody></table>`;
  }

  async function cambiar(correo, admin) {
    try {
      await api("/admin/administradores", { metodo: "POST", datos: { correo, admin } });
      avisar(form, admin ? `${correo} ahora es administrador.` : `${correo} ya no es administrador.`);
      form.reset();
      await pintar();
    } catch (err) {
      avisar(form, err.message, true);
    }
  }
  caja.addEventListener("click", (e) => {
    const correo = e.target.closest("button[data-correo]")?.dataset.correo;
    if (correo && confirm(`¿Quitar los permisos de administrador a ${correo}?`)) cambiar(correo, false);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    cambiar(form.correo.value, true);
  });

  try {
    await pintar();
  } catch (err) {
    mensajeError(caja, err);
  }
}
