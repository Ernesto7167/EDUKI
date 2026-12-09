const CLAVE_SESION_DOCENTE = "eduki_docente";
const RUTA_ROLES = "/frontend/pages/roles.html";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TABS = [
  { id: "estudiantes", titulo: "Estudiantes" },
  { id: "desempeno", titulo: "Desempeño" },
  { id: "errores", titulo: "Errores frecuentes" },
  { id: "actividad", titulo: "Actividad" },
];
const ORDENES = [
  ["puntos", "Más puntos"],
  ["acierto", "Mayor % de acierto"],
  ["partidas", "Más partidas"],
  ["actividad", "Actividad reciente"],
  ["nombre", "Nombre (A-Z)"],
];

const $ = (id) => document.getElementById(id);

function leerSesion() {
  try {
    const s = JSON.parse(sessionStorage.getItem(CLAVE_SESION_DOCENTE));
    return s?.access_token ? s : null;
  } catch {
    return null;
  }
}
let sesion = leerSesion();

function guardarSesion() {
  try {
    sessionStorage.setItem(CLAVE_SESION_DOCENTE, JSON.stringify(sesion));
  } catch {}
}
function cerrarSesion() {
  try {
    sessionStorage.removeItem(CLAVE_SESION_DOCENTE);
  } catch {}
  window.location.replace(RUTA_ROLES);
}

async function api(ruta, opciones = {}) {
  if (sesion.expires_at && Date.now() / 1000 >= sesion.expires_at) {
    cerrarSesion();
    throw new Error("Tu sesión terminó. Inicia sesión otra vez.");
  }
  let res;
  try {
    res = await fetch(`/api${ruta}`, {
      ...opciones,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sesion.access_token}`,
      },
    });
  } catch {
    throw new Error("No hay conexión con el servidor.");
  }
  const datos = await res.json().catch(() => ({}));
  if (res.status === 401) {
    cerrarSesion();
    throw new Error("Tu sesión terminó. Inicia sesión otra vez.");
  }
  if (!res.ok)
    throw new Error(
      datos.detalles?.[0]?.mensaje || datos.error || "Algo salió mal.",
    );
  return datos;
}

function h(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...hijos.flat().filter((x) => x != null && x !== false));
  return e;
}

const skelEstado = (...hijos) =>
  h(
    "div",
    { role: "status", "aria-busy": "true", "aria-label": "Cargando" },
    hijos,
  );

const cargando = (cont, skel = null) =>
  cont.replaceChildren(
    skel
      ? skelEstado(skel())
      : h(
          "div",
          { class: "cargando", role: "status" },
          h("span", { class: "spinner", "aria-hidden": "true" }),
          "Cargando…",
        ),
  );

const skelFilas = (cols) =>
  Array.from({ length: cols }, () => h("span", { class: "skel skel-celda" }));

function skelTabla(cols = 5, filas = 6) {
  const fila = (clase) => {
    const f = h("div", { class: `skel-fila ${clase}` }, skelFilas(cols));
    f.style.setProperty("--cols", cols);
    return f;
  };
  return h(
    "div",
    { class: "tabla-scroll", "aria-hidden": "true" },
    fila("skel-fila--head"),
    Array.from({ length: filas }, () => fila("")),
  );
}

const skelStats = (n = 5) =>
  h(
    "section",
    { class: "stats", "aria-hidden": "true" },
    Array.from({ length: n }, () =>
      h(
        "div",
        { class: "stat" },
        h("span", { class: "skel skel-etq" }),
        h("span", { class: "skel skel-valor" }),
      ),
    ),
  );

const skelCabecera = () =>
  h(
    "div",
    { class: "cabecera", "aria-hidden": "true" },
    h("span", { class: "skel skel-titulo" }),
    h(
      "div",
      { class: "cabecera-acciones" },
      h("span", { class: "skel skel-boton" }),
      h("span", { class: "skel skel-boton" }),
    ),
  );

const skelVista = () =>
  h("div", {}, skelCabecera(), skelStats(5), skelTabla(7, 5));

function skelGrafico() {
  const barras = Array.from({ length: 30 }, () => {
    const b = h("span", { class: "skel skel-barra" });
    b.style.height = `${15 + Math.random() * 75}%`;
    return b;
  });
  return h(
    "div",
    { class: "grafico", "aria-hidden": "true" },
    h("div", { class: "skel skel-sub" }),
    h("div", { class: "skel-grafico-area" }, barras),
  );
}

const skelFicha = () =>
  h(
    "div",
    {},
    h(
      "div",
      { class: "est-cabecera" },
      h("span", { class: "skel skel-avatar" }),
      h(
        "div",
        { class: "skel-col" },
        h("span", { class: "skel skel-titulo" }),
        h("span", { class: "skel skel-sub" }),
      ),
    ),
    skelStats(4),
    skelTabla(6, 4),
  );

const errorCaja = (cont, mensaje, reintentar) =>
  cont.replaceChildren(
    h(
      "div",
      { class: "error-caja", role: "alert" },
      h("p", { text: mensaje }),
      h("button", {
        type: "button",
        class: "btn btn--primario",
        text: "Reintentar",
        onclick: () => reintentar(),
      }),
    ),
  );

const vacio = (titulo, texto, accion) =>
  h(
    "div",
    { class: "vacio" },
    h("h3", { text: titulo }),
    h("p", { text: texto }),
    accion,
  );

let temporizadorToast;
function toast(mensaje) {
  const t = $("toast");
  t.textContent = mensaje;
  t.hidden = false;
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => {
    t.hidden = true;
  }, 3800);
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    toast("Código copiado");
  } catch {
    toast(`Código: ${texto}`);
  }
}

function mostrarError(id, mensaje) {
  $(id).textContent = mensaje;
  $(id).hidden = false;
}

const nf = new Intl.NumberFormat("es");
const fmtNum = (n) => nf.format(Number(n) || 0);
const fmtPct = (v) =>
  v == null ? "—" : `${Number(v).toFixed(1).replace(/\.0$/, "")} %`;
const fmtFecha = (iso) =>
  iso
    ? new Date(iso).toLocaleString("es", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
const fmtFechaCorta = (iso) =>
  iso ? new Date(iso).toLocaleDateString("es", { dateStyle: "medium" }) : "—";
const fmtDia = (fecha) =>
  new Date(`${fecha}T00:00:00Z`).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function haceCuanto(iso) {
  if (!iso) return "Sin actividad";
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "Ahora mismo";
  if (min < 60) return `Hace ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `Hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 30) return `Hace ${dias} d`;
  return fmtFechaCorta(iso);
}

const relClase = (v) =>
  v == null ? "neutro" : v >= 80 ? "alto" : v >= 50 ? "medio" : "bajo";

function barraRel(valor, max, clase) {
  const i = h("i", { class: `rel-${clase}` });
  i.style.width = `${max > 0 ? Math.min(100, (valor / max) * 100) : 0}%`;
  return h("span", { class: "pct-barra", "aria-hidden": "true" }, i);
}

function pctCelda(v) {
  return h(
    "div",
    { class: "pct-celda" },
    h("span", { class: "pct-valor", text: fmtPct(v) }),
    barraRel(
      v == null ? 0 : Number(v),
      100,
      relClase(v == null ? null : Number(v)),
    ),
  );
}

function avatar(url, nombre, grande = false) {
  const c = h("span", {
    class: `avatar${grande ? " avatar--grande" : ""}`,
    "aria-hidden": "true",
  });
  if (url && /^(https?:\/\/|\/|data:image\/)/i.test(url))
    c.append(h("img", { src: url, alt: "" }));
  else c.textContent = url || (nombre || "?").trim().charAt(0).toUpperCase();
  return c;
}

function statCard(etiqueta, valor, color, detalle) {
  return h(
    "div",
    { class: `stat stat--${color}` },
    h("span", { class: "stat-etq", text: etiqueta }),
    h("strong", { class: "stat-valor", text: valor }),
    detalle && h("span", { class: "stat-det", text: detalle }),
  );
}

function cabecera(titulo, sub, acciones = []) {
  return h(
    "div",
    { class: "cabecera" },
    h(
      "div",
      {},
      h("h1", { text: titulo }),
      sub && h("p", { class: "sub", text: sub }),
    ),
    h("div", { class: "cabecera-acciones" }, acciones),
  );
}

function tabla(cols, filas) {
  const thead = h(
    "thead",
    {},
    h(
      "tr",
      {},
      cols.map((c) =>
        h("th", { scope: "col", class: c.clase, text: c.titulo }),
      ),
    ),
  );
  const tbody = h(
    "tbody",
    {},
    filas.map((f) => {
      const tr = h(
        "tr",
        { class: f.alClic ? "fila-click" : null },
        f.celdas.map((c, i) => h("td", { class: cols[i].clase }, c)),
      );
      if (f.alClic) {
        tr.tabIndex = 0;
        tr.addEventListener("click", f.alClic);
        tr.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            f.alClic();
          }
        });
      }
      return tr;
    }),
  );
  return h(
    "div",
    { class: "tabla-scroll" },
    h("table", { class: "tabla" }, thead, tbody),
  );
}

function celdaCsv(v) {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const estado = {
  resumen: null,
  grupoActual: null,
  orden: "puntos",
  busqueda: "",
  juego: "",
  limite: 10,
  dias: 30,
  metrica: "partidas",
  cacheDesempeno: new Map(),
};
let token = 0;

function parseHash() {
  const [vista, id, tab] = location.hash.replace(/^#\/?/, "").split("/");
  if (vista === "grupo" && UUID_RE.test(id || "")) {
    return {
      vista: "grupo",
      id,
      tab: TABS.some((t) => t.id === tab) ? tab : "estudiantes",
    };
  }
  return { vista: "resumen" };
}
function irA(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}
function actualizar() {
  estado.resumen = null;
  estado.cacheDesempeno.clear();
  render();
}
const btnActualizar = () =>
  h("button", {
    type: "button",
    class: "btn btn--borde",
    text: "Actualizar",
    onclick: actualizar,
  });

async function render() {
  const t = ++token;
  const ruta = parseHash();
  const cont = $("contenido");

  if (!estado.resumen) {
    $("lista-grupos").replaceChildren(
      ...Array.from({ length: 3 }, () =>
        h("span", { class: "skel skel-grupo", "aria-hidden": "true" }),
      ),
    );
  }
  if (!estado.resumen || ruta.vista === "resumen") {
    cargando(cont, skelVista);
    try {
      estado.resumen = await api("/panel/resumen");
    } catch (err) {
      if (t === token) errorCaja(cont, err.message, render);
      return;
    }
    if (t !== token) return;
  }
  pintarLateral(ruta);
  window.scrollTo({ top: 0 });

  if (ruta.vista === "grupo") {
    const g = estado.resumen.grupos.find((x) => x.id === ruta.id);
    if (!g) {
      toast("No encontramos ese grupo");
      return irA("#resumen");
    }
    return vistaGrupo(g, ruta.tab, t);
  }
  vistaResumen();
}

function pintarLateral(ruta) {
  $("nav-resumen").classList.toggle("activo", ruta.vista === "resumen");
  if (ruta.vista === "resumen")
    $("nav-resumen").setAttribute("aria-current", "page");
  else $("nav-resumen").removeAttribute("aria-current");

  const grupos = estado.resumen?.grupos ?? [];
  $("lista-grupos").replaceChildren(
    ...(grupos.length
      ? grupos.map((g) => {
          const activo = ruta.vista === "grupo" && ruta.id === g.id;
          return h(
            "button",
            {
              type: "button",
              class: `grupo-item${activo ? " activo" : ""}`,
              "aria-current": activo ? "page" : null,
              onclick: () => irA(`#grupo/${g.id}/estudiantes`),
            },
            h("span", { class: "grupo-item-nombre", text: g.nombre }),
            h("span", {
              class: "grupo-item-meta",
              text: `${g.codigo_acceso} · ${g.estudiantes} est.`,
            }),
          );
        })
      : [h("p", { class: "lateral-vacio", text: "Aún no tienes grupos." })]),
  );
}

function vistaResumen() {
  const { totales, grupos } = estado.resumen;
  const nuevo = h("button", {
    type: "button",
    class: "btn btn--primario",
    text: "Crear mi primer grupo",
    onclick: () => abrirGrupoModal(null),
  });

  $("contenido").replaceChildren(
    cabecera("Resumen general", "Vista global de todos tus grupos", [
      btnActualizar(),
    ]),
    h(
      "section",
      { class: "stats" },
      statCard("Grupos", fmtNum(totales.grupos), "cielo"),
      statCard("Estudiantes", fmtNum(totales.estudiantes), "verde"),
      statCard("Partidas jugadas", fmtNum(totales.partidas), "violeta"),
      statCard("Puntos", fmtNum(totales.puntos), "ambar"),
      statCard("% de acierto", fmtPct(totales.porcentaje_acierto), "rosa"),
    ),
    grupos.length
      ? tabla(
          [
            { titulo: "Grupo" },
            { titulo: "Código" },
            { titulo: "Estudiantes", clase: "num" },
            { titulo: "Activos (7 d)", clase: "num" },
            { titulo: "Partidas", clase: "num" },
            { titulo: "Puntos", clase: "num" },
            { titulo: "% de acierto" },
          ],
          grupos.map((g) => ({
            celdas: [
              h("strong", { text: g.nombre }),
              g.codigo_acceso,
              fmtNum(g.estudiantes),
              fmtNum(g.activos_7d),
              fmtNum(g.partidas),
              fmtNum(g.puntos),
              pctCelda(g.porcentaje_acierto),
            ],
            alClic: () => irA(`#grupo/${g.id}/estudiantes`),
          })),
        )
      : vacio(
          "Todavía no tienes grupos",
          "Crea un grupo para obtener el código con el que tus estudiantes se registran.",
          nuevo,
        ),
  );
}

function vistaGrupo(g, tab, t) {
  if (estado.grupoActual !== g.id) {
    estado.grupoActual = g.id;
    estado.juego = "";
    estado.busqueda = "";
  }
  const panel = h("section", { class: "tab-panel", "aria-live": "polite" });

  $("contenido").replaceChildren(
    cabecera(g.nombre, null, [
      h(
        "span",
        { class: "codigo" },
        h("span", { class: "codigo-etq", text: "Código de acceso" }),
        h("strong", { class: "codigo-valor", text: g.codigo_acceso }),
        h("button", {
          type: "button",
          class: "btn btn--suave btn--chico",
          text: "Copiar",
          onclick: () => copiar(g.codigo_acceso),
        }),
      ),
      h("button", {
        type: "button",
        class: "btn btn--borde",
        text: "Renombrar",
        onclick: () => abrirGrupoModal(g),
      }),
      btnActualizar(),
    ]),
    h(
      "section",
      { class: "stats" },
      statCard("Estudiantes", fmtNum(g.estudiantes), "verde"),
      statCard("Activos (7 d)", fmtNum(g.activos_7d), "cielo"),
      statCard("Partidas", fmtNum(g.partidas), "violeta"),
      statCard("Puntos", fmtNum(g.puntos), "ambar"),
      statCard("% de acierto", fmtPct(g.porcentaje_acierto), "rosa"),
    ),
    h(
      "nav",
      { class: "tabs", "aria-label": "Secciones del grupo" },
      TABS.map((x) =>
        h("button", {
          type: "button",
          class: "tab",
          "aria-current": x.id === tab ? "page" : null,
          text: x.titulo,
          onclick: () => irA(`#grupo/${g.id}/${x.id}`),
        }),
      ),
    ),
    panel,
  );

  const vistas = {
    estudiantes: tabEstudiantes,
    desempeno: tabDesempeno,
    errores: tabErrores,
    actividad: tabActividad,
  };
  vistas[tab](g, panel, t);
}

async function obtenerDesempeno(g) {
  if (!estado.cacheDesempeno.has(g.id)) {
    const { desempeno } = await api(`/panel/grupos/${g.id}/desempeno`);
    estado.cacheDesempeno.set(g.id, desempeno);
  }
  return estado.cacheDesempeno.get(g.id);
}

async function tabEstudiantes(g, panel, t) {
  cargando(panel, () => skelTabla(6, 7));
  const pedir = async () =>
    (await api(`/panel/grupos/${g.id}/estudiantes?orden=${estado.orden}`))
      .estudiantes;

  let datos;
  try {
    datos = await pedir();
  } catch (err) {
    if (t === token)
      errorCaja(panel, err.message, () => tabEstudiantes(g, panel, t));
    return;
  }
  if (t !== token) return;

  if (!datos.length) {
    panel.replaceChildren(
      vacio(
        "Este grupo aún no tiene estudiantes",
        `Comparte el código ${g.codigo_acceso} para que se registren desde la pantalla de estudiante.`,
      ),
    );
    return;
  }

  const cols = [
    { titulo: "#", clase: "col-num" },
    { titulo: "Estudiante" },
    { titulo: "Puntos", clase: "num" },
    { titulo: "Partidas", clase: "num" },
    { titulo: "% de acierto" },
    { titulo: "Última actividad" },
  ];
  const lista = h("div");
  const contador = h("span", { class: "ayuda" });
  const buscar = h("input", {
    type: "search",
    class: "input",
    placeholder: "Buscar estudiante…",
    "aria-label": "Buscar estudiante",
    autocomplete: "off",
    value: estado.busqueda,
  });
  const orden = h(
    "select",
    { class: "input", "aria-label": "Ordenar por" },
    ORDENES.map(([v, txt]) =>
      h("option", { value: v, text: txt, selected: v === estado.orden }),
    ),
  );

  const fila = (e) => ({
    celdas: [
      estado.orden === "nombre" ? "" : e.posicion,
      h(
        "div",
        { class: "persona" },
        avatar(e.avatar_url, e.nombre),
        h("span", { class: "persona-nombre", text: e.nombre }),
        e.activo === false &&
          h("span", { class: "chip chip--gris", text: "Inactivo" }),
      ),
      fmtNum(e.puntos_totales),
      fmtNum(e.partidas_jugadas),
      pctCelda(e.porcentaje_acierto),
      h("span", {
        title: fmtFecha(e.ultima_actividad),
        text: haceCuanto(e.ultima_actividad),
      }),
    ],
    alClic: () => abrirEstudiante(e.estudiante_id),
  });

  const pintar = () => {
    const q = norm(buscar.value.trim());
    const filas = datos.filter((e) => !q || norm(e.nombre).includes(q));
    contador.textContent = `${filas.length} de ${datos.length} estudiantes`;
    lista.replaceChildren(
      filas.length
        ? tabla(cols, filas.map(fila))
        : vacio("Sin resultados", "Prueba con otro nombre."),
    );
  };

  buscar.addEventListener("input", () => {
    estado.busqueda = buscar.value;
    pintar();
  });
  orden.addEventListener("change", async () => {
    estado.orden = orden.value;
    try {
      const nuevos = await pedir();
      if (t !== token) return;
      datos = nuevos;
      pintar();
    } catch (err) {
      toast(err.message);
    }
  });

  panel.replaceChildren(
    h("div", { class: "herramientas" }, buscar, orden, contador),
    lista,
  );
  pintar();
}

async function tabDesempeno(g, panel, t) {
  cargando(panel, () => skelTabla(7, 6));
  let filas;
  try {
    filas = await obtenerDesempeno(g);
  } catch (err) {
    if (t === token)
      errorCaja(panel, err.message, () => tabDesempeno(g, panel, t));
    return;
  }
  if (t !== token) return;

  if (!filas.length) {
    panel.replaceChildren(
      vacio(
        "Todavía no hay partidas finalizadas",
        "Cuando tus estudiantes terminen partidas, verás aquí el rendimiento por juego y nivel.",
      ),
    );
    return;
  }

  const reforzar = filas
    .filter(
      (f) =>
        f.partidas >= 3 &&
        f.porcentaje_acierto != null &&
        f.porcentaje_acierto < 60,
    )
    .sort((a, b) => a.porcentaje_acierto - b.porcentaje_acierto)[0];

  panel.replaceChildren(
    reforzar &&
      h(
        "div",
        { class: "aviso", role: "note" },
        h("strong", { text: "Para reforzar: " }),
        `${reforzar.juego_nombre} (${reforzar.nivel_nombre}) tiene ${fmtPct(reforzar.porcentaje_acierto)} de acierto en ${fmtNum(reforzar.partidas)} partidas.`,
      ),
    tabla(
      [
        { titulo: "Materia" },
        { titulo: "Juego" },
        { titulo: "Nivel" },
        { titulo: "Estudiantes", clase: "num" },
        { titulo: "Partidas", clase: "num" },
        { titulo: "Puntos", clase: "num" },
        { titulo: "% de acierto" },
      ],
      filas.map((f) => ({
        celdas: [
          f.materia,
          h("strong", { text: f.juego_nombre }),
          f.nivel_nombre,
          fmtNum(f.estudiantes),
          fmtNum(f.partidas),
          fmtNum(f.puntos),
          pctCelda(f.porcentaje_acierto),
        ],
      })),
    ),
  );
}

async function tabErrores(g, panel, t) {
  cargando(panel, () => skelTabla(5, 6));
  let juegos = [];
  try {
    const d = await obtenerDesempeno(g);
    juegos = [...new Map(d.map((x) => [x.juego, x.juego_nombre]))];
  } catch {}
  if (t !== token) return;

  const lista = h("div");
  const selJuego = h(
    "select",
    { class: "input", "aria-label": "Filtrar por juego" },
    h("option", { value: "", text: "Todos los juegos" }),
    juegos.map(([codigo, nombre]) =>
      h("option", {
        value: codigo,
        text: nombre,
        selected: codigo === estado.juego,
      }),
    ),
  );
  const selLimite = h(
    "select",
    { class: "input", "aria-label": "Cantidad de preguntas" },
    [10, 20, 50].map((n) =>
      h("option", {
        value: n,
        text: `Top ${n}`,
        selected: n === estado.limite,
      }),
    ),
  );

  const cargar = async () => {
    cargando(lista);
    try {
      const q = new URLSearchParams({ limit: estado.limite });
      if (estado.juego) q.set("juego", estado.juego);
      const { errores } = await api(`/panel/grupos/${g.id}/errores?${q}`);
      if (t !== token) return;
      if (!errores.length) {
        lista.replaceChildren(
          vacio(
            "Sin errores registrados",
            "Todavía no hay respuestas incorrectas para mostrar con este filtro.",
          ),
        );
        return;
      }
      const max = errores[0].errores;
      lista.replaceChildren(
        tabla(
          [
            { titulo: "#", clase: "col-num" },
            { titulo: "Pregunta" },
            { titulo: "Juego" },
            { titulo: "Respuesta correcta" },
            { titulo: "Errores" },
          ],
          errores.map((e, i) => ({
            celdas: [
              i + 1,
              h("span", { class: "enunciado", text: e.enunciado }),
              e.juego_nombre,
              h("strong", { text: e.respuesta_correcta }),
              h(
                "div",
                { class: "pct-celda" },
                h("span", { class: "pct-valor", text: fmtNum(e.errores) }),
                barraRel(e.errores, max, "bajo"),
              ),
            ],
          })),
        ),
      );
    } catch (err) {
      if (t === token) errorCaja(lista, err.message, cargar);
    }
  };

  selJuego.addEventListener("change", () => {
    estado.juego = selJuego.value;
    cargar();
  });
  selLimite.addEventListener("change", () => {
    estado.limite = Number(selLimite.value);
    cargar();
  });

  panel.replaceChildren(
    h(
      "div",
      { class: "herramientas" },
      selJuego,
      selLimite,
      h("span", {
        class: "ayuda",
        text: "Preguntas que más se fallan en la primera respuesta. Útiles para decidir qué reforzar.",
      }),
    ),
    lista,
  );
  cargar();
}

function grafico(serie, metrica) {
  const max = Math.max(1, ...serie.map((d) => d[metrica]));
  const unidad = metrica === "puntos" ? "puntos" : "partidas";
  const area = h(
    "div",
    {
      class: "grafico-area",
      role: "img",
      "aria-label": `Gráfico de ${unidad} por día, de ${fmtDia(serie[0].fecha)} a ${fmtDia(serie[serie.length - 1].fecha)}`,
    },
    serie.map((d) => {
      const barra = h("span", {
        class: d[metrica] ? "barra-dia" : "barra-dia barra-dia--vacia",
      });
      if (d[metrica])
        barra.style.height = `${Math.max(3, (d[metrica] / max) * 100)}%`;
      return h(
        "div",
        {
          class: "col-dia",
          title: `${fmtDia(d.fecha)}: ${fmtNum(d[metrica])} ${unidad}`,
        },
        barra,
      );
    }),
  );
  const medio = serie[Math.floor(serie.length / 2)];
  return h(
    "div",
    { class: "grafico" },
    h("div", {
      class: "grafico-max",
      text: `Máximo: ${fmtNum(max)} ${unidad}`,
    }),
    area,
    h(
      "div",
      { class: "grafico-ejes" },
      h("span", { text: fmtDia(serie[0].fecha) }),
      h("span", { text: fmtDia(medio.fecha) }),
      h("span", { text: fmtDia(serie[serie.length - 1].fecha) }),
    ),
    h("p", { class: "grafico-nota", text: "Las fechas están en hora UTC." }),
  );
}

async function tabActividad(g, panel, t) {
  const resumenBox = h("div");
  const graficoBox = h("div");
  let serie = [];

  const selDias = h(
    "select",
    { class: "input", "aria-label": "Periodo" },
    [7, 14, 30, 60, 90].map((d) =>
      h("option", {
        value: d,
        text: `Últimos ${d} días`,
        selected: d === estado.dias,
      }),
    ),
  );
  const botones = [
    ["partidas", "Partidas"],
    ["puntos", "Puntos"],
  ].map(([m, txt]) =>
    h("button", {
      type: "button",
      class: "segmento-btn",
      "data-m": m,
      text: txt,
      "aria-pressed": String(m === estado.metrica),
      onclick: () => {
        estado.metrica = m;
        botones.forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.m === m)),
        );
        pintar();
      },
    }),
  );

  const pintar = () => {
    const total = (k) => serie.reduce((a, d) => a + d[k], 0);
    const activos = serie.filter((d) => d.partidas > 0).length;
    const mejor = serie.reduce(
      (m, d) => (d.partidas > (m?.partidas ?? 0) ? d : m),
      null,
    );
    resumenBox.replaceChildren(
      h(
        "div",
        { class: "stats" },
        statCard("Partidas", fmtNum(total("partidas")), "cielo"),
        statCard("Puntos", fmtNum(total("puntos")), "ambar"),
        statCard(
          "Días con actividad",
          `${activos} de ${serie.length}`,
          "verde",
        ),
        statCard(
          "Día más activo",
          mejor ? fmtDia(mejor.fecha) : "—",
          "violeta",
          mejor ? `${fmtNum(mejor.partidas)} partidas` : null,
        ),
      ),
    );
    graficoBox.replaceChildren(grafico(serie, estado.metrica));
  };

  const cargar = async () => {
    cargando(graficoBox, skelGrafico);
    try {
      const r = await api(
        `/panel/grupos/${g.id}/actividad?dias=${estado.dias}`,
      );
      if (t !== token) return;
      serie = r.actividad;
      pintar();
    } catch (err) {
      if (t === token) errorCaja(graficoBox, err.message, cargar);
    }
  };

  selDias.addEventListener("change", () => {
    estado.dias = Number(selDias.value);
    cargar();
  });

  panel.replaceChildren(
    h(
      "div",
      { class: "herramientas" },
      selDias,
      h(
        "div",
        { class: "segmento", role: "group", "aria-label": "Métrica" },
        botones,
      ),
    ),
    resumenBox,
    graficoBox,
  );
  cargar();
}

let tokenEst = 0;
let fichaEst = null;
const POR_PAGINA = 20;

async function abrirEstudiante(id) {
  const modal = $("est-modal");
  const cuerpo = $("est-cuerpo");
  const t = ++tokenEst;
  cargando(cuerpo, skelFicha);
  if (!modal.open) modal.showModal();
  try {
    const datos = await api(`/panel/estudiantes/${id}`);
    if (t !== tokenEst) return;
    fichaEst = {
      datos,
      partidas: datos.partidas_recientes,
      hayMas: datos.partidas_recientes.length >= 10,
    };
    pintarFicha();
  } catch (err) {
    if (t === tokenEst)
      errorCaja(cuerpo, err.message, () => abrirEstudiante(id));
  }
}

function pintarFicha() {
  const { datos } = fichaEst;
  const e = datos.estudiante;
  const r = datos.resumen ?? {};
  const desempeno = [...datos.desempeno].sort(
    (a, b) =>
      a.materia.localeCompare(b.materia) || a.juego.localeCompare(b.juego),
  );

  $("est-cuerpo").replaceChildren(
    h(
      "div",
      { class: "est-cabecera" },
      avatar(e.avatares?.url, e.nombre, true),
      h(
        "div",
        {},
        h("h2", { text: e.nombre }),
        h("p", {
          class: "sub",
          text: `${e.grupo.nombre} · Registrado el ${fmtFechaCorta(e.created_at)}`,
        }),
      ),
      e.activo === false &&
        h("span", { class: "chip chip--gris", text: "Inactivo" }),
      h(
        "button",
        {
          type: "button",
          class: "btn btn--chico btn--clave est-pin-btn",
          onclick: () => abrirPinModal(e),
        },
        h("span", { class: "btn-icono", "aria-hidden": "true", text: "🔑" }),
        "Cambiar clave",
      ),
    ),
    h(
      "div",
      { class: "stats" },
      statCard("Puntos totales", fmtNum(r.puntos_totales), "ambar"),
      statCard("Partidas", fmtNum(r.partidas_jugadas), "violeta"),
      statCard("% de acierto", fmtPct(r.porcentaje_acierto), "rosa"),
      statCard(
        "Última actividad",
        haceCuanto(r.ultima_actividad),
        "cielo",
        r.ultima_actividad ? fmtFecha(r.ultima_actividad) : null,
      ),
    ),
    h("h3", { class: "subtitulo", text: "Desempeño por juego" }),
    desempeno.length
      ? tabla(
          [
            { titulo: "Juego" },
            { titulo: "Materia" },
            { titulo: "Nivel" },
            { titulo: "Partidas", clase: "num" },
            { titulo: "Puntos", clase: "num" },
            { titulo: "% de acierto" },
          ],
          desempeno.map((d) => ({
            celdas: [
              h("strong", { text: d.juego }),
              d.materia,
              d.nivel,
              fmtNum(d.partidas),
              fmtNum(d.puntos),
              pctCelda(d.porcentaje_acierto),
            ],
          })),
        )
      : h("p", { class: "sub", text: "Todavía no ha jugado." }),
    h("h3", { class: "subtitulo", text: "Partidas" }),
    h("div", { id: "est-partidas" }),
  );
  pintarPartidas();
}

function pintarPartidas() {
  const { datos, partidas, hayMas } = fichaEst;
  const caja = $("est-partidas");
  if (!partidas.length) {
    caja.replaceChildren(
      h("p", { class: "sub", text: "Sin partidas registradas." }),
    );
    return;
  }
  caja.replaceChildren(
    tabla(
      [
        { titulo: "Fecha" },
        { titulo: "Juego" },
        { titulo: "Nivel" },
        { titulo: "Aciertos" },
        { titulo: "% de acierto" },
        { titulo: "Puntos", clase: "num" },
      ],
      partidas.map((p) => {
        const fin = !!p.finalizada_en;
        return {
          celdas: [
            fmtFecha(p.iniciada_en),
            h("strong", { text: p.juegos?.nombre ?? "—" }),
            p.niveles_dificultad?.nombre ?? "Sin nivel",
            fin
              ? `${p.aciertos} de ${p.total_preguntas}`
              : h("span", { class: "chip chip--ambar", text: "Sin terminar" }),
            fin ? pctCelda(p.porcentaje_acierto) : "—",
            fmtNum(p.puntos),
          ],
          alClic: () => verPartida(p.id),
        };
      }),
    ),
    hayMas &&
      h(
        "div",
        { class: "mas" },
        h("button", {
          type: "button",
          class: "btn btn--borde",
          text: "Cargar más partidas",
          onclick: async (ev) => {
            const btn = ev.currentTarget;
            btn.disabled = true;
            try {
              const r = await api(
                `/panel/estudiantes/${datos.estudiante.id}/partidas?limit=${POR_PAGINA}&offset=${partidas.length}`,
              );
              fichaEst.partidas = [...partidas, ...r.partidas];
              fichaEst.hayMas = r.partidas.length === POR_PAGINA;
              pintarPartidas();
            } catch (err) {
              toast(err.message);
              btn.disabled = false;
            }
          },
        }),
      ),
  );
}

async function verPartida(id) {
  const cuerpo = $("est-cuerpo");
  const t = ++tokenEst;
  cargando(cuerpo, skelFicha);
  try {
    const d = await api(`/panel/partidas/${id}`);
    if (t !== tokenEst) return;
    const p = d.partida;
    const fin = !!p.finalizada_en;
    cuerpo.replaceChildren(
      h("button", {
        type: "button",
        class: "btn btn--suave btn--chico",
        text: `← Volver a ${d.estudiante.nombre}`,
        onclick: () => pintarFicha(),
      }),
      h(
        "div",
        { class: "est-cabecera", style: "margin-top:1rem" },
        h(
          "div",
          {},
          h("h2", {
            text: `${p.juegos?.nombre ?? "Partida"}${p.niveles_dificultad ? ` · ${p.niveles_dificultad.nombre}` : ""}`,
          }),
          h("p", {
            class: "sub",
            text: `${d.estudiante.nombre} · ${fmtFecha(p.iniciada_en)}`,
          }),
        ),
      ),
      h(
        "div",
        { class: "stats" },
        statCard("Puntos", fmtNum(p.puntos), "ambar"),
        statCard(
          "Aciertos a la primera",
          fin ? `${p.aciertos} de ${p.total_preguntas}` : "—",
          "verde",
        ),
        statCard("% de acierto", fmtPct(p.porcentaje_acierto), "rosa"),
        statCard(
          "Estado",
          fin ? "Terminada" : "Sin terminar",
          "cielo",
          fin ? fmtFecha(p.finalizada_en) : null,
        ),
      ),
      h("h3", { class: "subtitulo", text: "Respuestas" }),
      d.respuestas.length
        ? tabla(
            [
              { titulo: "#", clase: "col-num" },
              { titulo: "Pregunta" },
              { titulo: "Respondió" },
              { titulo: "Correcta" },
              { titulo: "Resultado" },
              { titulo: "Tiempo", clase: "num" },
            ],
            d.respuestas.map((r, i) => ({
              celdas: [
                i + 1,
                h("span", { class: "enunciado", text: r.enunciado }),
                r.respuesta_dada ?? "(sin respuesta)",
                h("strong", { text: r.respuesta_correcta }),
                h("span", {
                  class: `chip ${r.es_correcta ? "chip--verde" : "chip--rosa"}`,
                  text: r.es_correcta ? "Correcta" : "Incorrecta",
                }),
                r.tiempo_ms == null
                  ? "—"
                  : `${(r.tiempo_ms / 1000).toFixed(1)} s`,
              ],
            })),
          )
        : h("p", {
            class: "sub",
            text: "Esta partida no tiene respuestas registradas.",
          }),
    );
  } catch (err) {
    if (t !== tokenEst) return;
    toast(err.message);
    pintarFicha();
  }
}

let grupoEditando = null;

function abrirGrupoModal(g) {
  grupoEditando = g;
  $("grupo-titulo").textContent = g ? "Renombrar grupo" : "Nuevo grupo";
  $("grupo-enviar").textContent = g ? "Guardar" : "Crear grupo";
  $("grupo-ayuda").hidden = !!g;
  $("grupo-error").hidden = true;
  $("grupo-nombre").value = g ? g.nombre : "";
  $("grupo-enviar").disabled = false;
  $("grupo-modal").showModal();
  $("grupo-nombre").focus();
}

async function enviarGrupo(e) {
  e.preventDefault();
  const nombre = $("grupo-nombre").value.trim().replace(/\s+/g, " ");
  $("grupo-error").hidden = true;
  if (!nombre)
    return mostrarError("grupo-error", "Escribe el nombre del grupo.");

  $("grupo-enviar").disabled = true;
  try {
    if (grupoEditando) {
      await api(`/grupos/${grupoEditando.id}`, {
        method: "PATCH",
        body: JSON.stringify({ nombre }),
      });
      $("grupo-modal").close();
      toast("Grupo actualizado");
      actualizar();
    } else {
      const { grupo } = await api("/grupos", {
        method: "POST",
        body: JSON.stringify({ nombre }),
      });
      $("grupo-modal").close();
      estado.resumen = null;
      toast(`Grupo creado. Código: ${grupo.codigo_acceso}`);
      irA(`#grupo/${grupo.id}/estudiantes`);
    }
  } catch (err) {
    mostrarError("grupo-error", err.message);
    $("grupo-enviar").disabled = false;
  }
}

let estudiantePin = null;

function abrirPinModal(est) {
  estudiantePin = est;
  $("pin-estudiante").textContent = est.nombre;
  $("pin-error").hidden = true;
  $("pin-valor").value = "";
  $("pin-enviar").disabled = false;
  $("pin-modal").showModal();
  $("pin-valor").focus();
}

async function enviarPin(e) {
  e.preventDefault();
  $("pin-error").hidden = true;
  const pin = $("pin-valor").value;

  if (!/^\d{3}$/.test(pin))
    return mostrarError(
      "pin-error",
      "La clave debe tener exactamente 3 números.",
    );

  $("pin-enviar").disabled = true;
  try {
    await api(`/panel/estudiantes/${estudiantePin.id}/pin`, {
      method: "PATCH",
      body: JSON.stringify({ pin }),
    });
    $("pin-modal").close();
    toast(`Clave de ${estudiantePin.nombre} actualizada`);
  } catch (err) {
    mostrarError("pin-error", err.message);
    $("pin-enviar").disabled = false;
  }
}

let nombreOriginal = "";

async function abrirPerfil() {
  $("perfil-error").hidden = true;
  $("perfil-password").value = "";
  $("perfil-nombre").value = sesion.docente?.nombre ?? "";
  $("perfil-email").value = sesion.docente?.email ?? "";
  $("perfil-enviar").disabled = false;
  nombreOriginal = $("perfil-nombre").value;
  $("perfil-modal").showModal();
  try {
    const { docente } = await api("/docentes/me");
    $("perfil-nombre").value = docente.nombre;
    $("perfil-email").value = docente.email ?? "";
    nombreOriginal = docente.nombre;
  } catch (err) {
    mostrarError("perfil-error", err.message);
  }
}

async function enviarPerfil(e) {
  e.preventDefault();
  $("perfil-error").hidden = true;
  const nombre = $("perfil-nombre").value.trim().replace(/\s+/g, " ");
  const password = $("perfil-password").value;

  if (nombre.length < 2)
    return mostrarError("perfil-error", "Escribe tu nombre (mínimo 2 letras).");
  if (password && password.length < 6)
    return mostrarError(
      "perfil-error",
      "La contraseña debe tener al menos 6 caracteres.",
    );

  const cuerpo = {};
  if (nombre !== nombreOriginal) cuerpo.nombre = nombre;
  if (password) cuerpo.password = password;
  if (!Object.keys(cuerpo).length) return $("perfil-modal").close();

  $("perfil-enviar").disabled = true;
  try {
    const { docente } = await api("/docentes/me", {
      method: "PATCH",
      body: JSON.stringify(cuerpo),
    });
    sesion.docente = { ...sesion.docente, nombre: docente.nombre };
    guardarSesion();
    $("docente-nombre").textContent = docente.nombre;
    $("perfil-modal").close();
    toast("Perfil actualizado");
  } catch (err) {
    mostrarError("perfil-error", err.message);
    $("perfil-enviar").disabled = false;
  }
}

function iniciar() {
  $("docente-nombre").textContent = sesion.docente?.nombre ?? "";

  $("btn-salir").addEventListener("click", cerrarSesion);
  $("btn-perfil").addEventListener("click", abrirPerfil);
  $("btn-nuevo-grupo").addEventListener("click", () => abrirGrupoModal(null));
  $("nav-resumen").addEventListener("click", () => irA("#resumen"));

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cerrar]");
    if (b) b.closest("dialog")?.close();
  });
  document.querySelectorAll("dialog").forEach((d) =>
    d.addEventListener("click", (e) => {
      if (e.target === d) d.close();
    }),
  );
  $("est-modal").addEventListener("close", () => {
    tokenEst++;
    fichaEst = null;
  });

  $("grupo-form").addEventListener("submit", enviarGrupo);
  $("perfil-form").addEventListener("submit", enviarPerfil);

  $("pin-form").addEventListener("submit", enviarPin);
  $("pin-valor").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 3);
  });

  window.addEventListener("hashchange", render);
  render();
}

if (!sesion) window.location.replace(RUTA_ROLES);
else iniciar();
