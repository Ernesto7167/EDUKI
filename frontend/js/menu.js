const RUTA_JUEGOS = "/frontend/games";
const RUTA_ROLES = "/frontend/pages/roles.html";
const CLAVE_SESION = "eduki_estudiante";

const $ = (id) => document.getElementById(id);

const TEMAS = {
  cuantos: ["#fb7185", "#ef4444", "#fecdd3"],
  sumar: ["#38bdf8", "#3b82f6", "#bae6fd"],
  restar: ["#a78bfa", "#a855f7", "#ddd6fe"],
  multiplicar: ["#22d3ee", "#14b8a6", "#a5f3fc"],
  dividir: ["#f472b6", "#e11d48", "#fbcfe8"],
  letra: ["#fbbf24", "#f97316", "#fde68a"],
  lectura: ["#facc15", "#f59e0b", "#fef08a"],
  lluvia: ["#60a5fa", "#6366f1", "#bfdbfe"],
  memoria: ["#a3e635", "#22c55e", "#d9f99d"],
  "memo-palabras": ["#34d399", "#0d9488", "#a7f3d0"],
  dibujo: ["#e879f9", "#ec4899", "#f5d0fe"],
  globos: ["#fb923c", "#ef4444", "#fed7aa"],
  fabrica: ["#94a3b8", "#475569", "#e2e8f0"],
  sopa: ["#818cf8", "#9333ea", "#c7d2fe"],
  combinacion: ["#2dd4bf", "#0284c7", "#99f6e4"],
};
const TEMA_DEFECTO = ["#38bdf8", "#3b82f6", "#bae6fd"];

function aplicarTema(el, codigo) {
  const [a, b, borde] = TEMAS[codigo] ?? TEMA_DEFECTO;
  el.style.setProperty("--g1", a);
  el.style.setProperty("--g2", b);
  el.style.setProperty("--borde", borde);
}

function leerSesion() {
  try {
    const s = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
    return s?.token ? s : null;
  } catch {
    return null;
  }
}

const sesion = leerSesion();
if (!sesion) {
  window.location.replace(RUTA_ROLES);
} else {
  iniciar();
}

function iniciar() {
  const kiko = document.querySelector("eduki-mascot");
  const grid = $("game-grid");
  const modal = $("game-modal");
  let niveles = [];

  const nombre = sesion.estudiante?.nombre;
  kiko.phrases = [
    nombre ? `¡Hola, ${nombre}! Toca un juego 👇` : "¡Hola! Toca un juego 👇",
    "¿Quieres sumar o restar? ➕➖",
    "¡Aprender jugando es lo mejor! 🎉",
    "¡Yo me quedo con la memoria! 🧠",
    "¡Tú puedes con todo! ⭐",
  ];

  async function api(ruta) {
    let res;
    try {
      res = await fetch(`/api${ruta}`);
    } catch {
      throw new Error("No hay conexión con el servidor. ¡Intenta otra vez!");
    }
    const datos = await res.json().catch(() => ({}));
    if (!res.ok)
      throw new Error(datos.error || "Algo salió mal. ¡Intenta otra vez!");
    return datos;
  }

  function mostrarEstado(texto, conReintento = false) {
    $("menu-estado").textContent = texto;
    $("menu-estado").hidden = false;
    $("menu-reintentar").hidden = !conReintento;
  }

  function pintarSkeleton(cantidad = 15) {
    grid.setAttribute("aria-busy", "true");
    grid.replaceChildren(
      ...Array.from({ length: cantidad }, () => {
        const t = document.createElement("div");
        t.className = "juego-skel";
        t.setAttribute("aria-hidden", "true");
        t.innerHTML =
          '<span class="skel skel-icono"></span>' +
          '<span class="skel skel-texto"></span>';
        return t;
      }),
    );
  }

  async function cargar() {
    $("menu-estado").hidden = true;
    $("menu-reintentar").hidden = true;
    pintarSkeleton();

    try {
      const [resJuegos, resNiveles] = await Promise.all([
        api("/juegos"),
        api("/niveles"),
      ]);
      niveles = resNiveles.niveles;

      if (!resJuegos.juegos.length) {
        grid.replaceChildren();
        return mostrarEstado("Todavía no hay juegos. ¡Vuelve pronto!");
      }
      grid.replaceChildren(...resJuegos.juegos.map(crearTarjeta));
    } catch (err) {
      grid.replaceChildren();
      mostrarEstado(err.message, true);
    } finally {
      grid.removeAttribute("aria-busy");
    }
  }

  function crearIcono(valor, clase) {
    const caja = document.createElement("span");
    caja.className = clase;
    caja.setAttribute("aria-hidden", "true");
    pintarIcono(caja, valor);
    return caja;
  }
  function pintarIcono(caja, valor) {
    const v = valor || "🎮";
    if (/^(\/|data:image\/)/i.test(v)) {
      const img = document.createElement("img");
      img.src = v;
      img.alt = "";
      caja.replaceChildren(img);
    } else {
      caja.textContent = v;
    }
  }

  function crearTarjeta(g) {
    const pronto = !g.disponible;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `game-btn juego${pronto ? " juego--pronto" : ""}`;
    btn.setAttribute("aria-label", pronto ? `${g.nombre} (pronto)` : g.nombre);
    aplicarTema(btn, g.codigo);

    const texto = document.createElement("span");
    texto.className = "juego-nombre";
    texto.textContent = g.nombre;

    const flecha = document.createElement("span");
    flecha.className = "juego-flecha";
    flecha.setAttribute("aria-hidden", "true");
    flecha.textContent = "›";

    btn.append(crearIcono(g.icono_url, "juego-emoji"), texto, flecha);

    if (pronto) {
      const etiqueta = document.createElement("span");
      etiqueta.className = "juego-pronto";
      etiqueta.textContent = "Pronto";
      btn.append(etiqueta);
    }

    const decir = () => kiko.say(g.descripcion || g.nombre, false);
    btn.addEventListener("mouseenter", decir);
    btn.addEventListener("focus", decir);
    btn.addEventListener("click", (e) => abrirJuego(e, g));
    return btn;
  }

  function abrirJuego(e, g) {
    popStars(e);

    if (!g.disponible) {
      const aviso = `¡"${g.nombre}" llegará pronto!`;
      kiko.say(aviso);
      speak(aviso);
      return;
    }

    if (!g.tiene_niveles) {
      celebrate();
      speak(`${g.descripcion || ""} ¡Vamos a jugar!`);
      setTimeout(() => iniciarJuego(g, null), 700);
      return;
    }

    speak(`${g.descripcion || ""} ¿Qué nivel eliges?`);

    aplicarTema(modal, g.codigo);
    pintarIcono($("modal-emoji"), g.icono_url);
    $("modal-title").textContent = g.nombre;

    const lista = $("level-list");
    if (!niveles.length) {
      const vacio = document.createElement("p");
      vacio.className = "nivel-vacio";
      vacio.textContent = "No hay niveles disponibles por ahora.";
      lista.replaceChildren(vacio);
    } else {
      lista.replaceChildren(...niveles.map((n) => crearNivel(g, n)));
    }

    modal.showModal();
  }

  function crearNivel(g, n) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "game-btn nivel";
    b.setAttribute(
      "aria-label",
      n.edad_texto ? `${n.nombre}, ${n.edad_texto}` : n.nombre,
    );

    const titulo = document.createElement("span");
    titulo.className = "nivel-nombre";
    titulo.textContent = n.nombre;

    const detalle = document.createElement("span");
    detalle.className = "nivel-edad";
    detalle.textContent =
      `${"⭐".repeat(n.estrellas || 0)} ${n.edad_texto || ""}`.trim();

    b.append(titulo, detalle);
    b.addEventListener("click", (ev) => elegirNivel(ev, g, n));
    return b;
  }

  function elegirNivel(e, g, n) {
    popStars(e);
    celebrate();
    speak(`¡Genial! ${n.nombre}. ¡Vamos a jugar!`);
    setTimeout(() => iniciarJuego(g, n), 700);
  }

  function iniciarJuego(g, n) {
    if (modal.open) modal.close();
    const url = `${RUTA_JUEGOS}/${encodeURIComponent(g.codigo)}/index.html`;
    window.location.href = n
      ? `${url}?nivel=${encodeURIComponent(n.codigo)}`
      : url;
  }

  $("modal-cerrar").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.close();
  });
  modal.addEventListener("close", detenerVoz);

  $("menu-reintentar").addEventListener("click", cargar);

  cargar();
}
