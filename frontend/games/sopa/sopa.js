const JUEGO = "sopa";

const DIR = {
  E: [0, 1],
  S: [1, 0],
  SE: [1, 1],
  NE: [-1, 1],
  O: [0, -1],
  N: [-1, 0],
};
const DIR8 = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
];

const w = (t, e = "") => ({ t, e });

const LEVEL_CONFIG = {
  inicial: {
    n: 6,
    total: 4,
    imagenes: true,
    dirs: [DIR.E, DIR.S],
    pool: [
      w("Pan", "🍞"),
      w("Oso", "🐻"),
      w("Sol", "☀️"),
      w("Tren", "🚆"),
      w("Pez", "🐟"),
      w("Uva", "🍇"),
      w("Luna", "🌙"),
      w("Vaca", "🐮"),
      w("Pato", "🦆"),
      w("Flor", "🌸"),
      w("Mono", "🐵"),
    ],
  },
  basico: {
    n: 8,
    total: 6,
    imagenes: true,
    dirs: [DIR.E, DIR.S],
    pool: [
      w("Casa", "🏠"),
      w("Gato", "🐱"),
      w("Cama", "🛏️"),
      w("Foca", "🦭"),
      w("Sapo", "🐸"),
      w("Perro", "🐕"),
      w("Queso", "🧀"),
      w("Conejo", "🐰"),
      w("Tigre", "🐯"),
      w("Libro", "📖"),
      w("Silla", "🪑"),
    ],
  },
  intermedio: {
    n: 10,
    total: 8,
    imagenes: true,
    dirs: [DIR.E, DIR.S, DIR.SE],
    pool: [
      w("Pelota", "🏀"),
      w("Camello", "🐫"),
      w("Tomate", "🍅"),
      w("Payaso", "🤡"),
      w("Caballo", "🐎"),
      w("Cámara", "📷"),
      w("Ballena", "🐋"),
      w("Planeta", "🪐"),
      w("Guitarra", "🎸"),
      w("Elefante", "🐘"),
      w("Cohete", "🚀"),
      w("Tortuga", "🐢"),
    ],
  },
  avanzado: {
    n: 12,
    total: 12,
    imagenes: false,
    dirs: [DIR.E, DIR.S, DIR.SE, DIR.NE, DIR.O, DIR.N],
    pool: [
      w("Calabaza"),
      w("Lavadora"),
      w("Computadora"),
      w("Chocolate"),
      w("Caramelo"),
      w("Mariposa"),
      w("Teléfono"),
      w("Zapatilla"),
      w("Cocodrilo"),
      w("Mandarina"),
      w("Elefante"),
      w("Bicicleta"),
      w("Dinosaurio"),
      w("Zanahoria"),
      w("Hamburguesa"),
      w("Helicóptero"),
    ],
  },
};

const LETRAS = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");

const PALETA = [
  "#86efac",
  "#93c5fd",
  "#fda4af",
  "#fcd34d",
  "#c4b5fd",
  "#5eead4",
  "#fdba74",
  "#f9a8d4",
  "#bef264",
  "#a5b4fc",
  "#67e8f9",
  "#fca5a5",
];

const retries = [
  "¡Casi! Prueba otra vez 🤔",
  "¡Ups! Esa no es. ¡Inténtalo! 💪",
  "¡Tú puedes! Sigue buscando 👀",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

let grid = [];
let celdas = [];
let palabras = [];
let encontradas = 0;
let terminado = false;
let tInicio = 0,
  tAnterior = 0,
  tFinal = 0,
  timerId = 0;
let ancla = null;
let arrastre = null;
let seleccion = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

const clave = (t) =>
  t
    .toUpperCase()
    .replace(/Ñ/g, "\u0001")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0001/g, "Ñ");

const formatear = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function generarSopa(lista, n, dirs) {
  const ordenadas = [...lista].sort((a, b) => b.k.length - a.k.length);

  for (let intento = 0; intento < 200; intento++) {
    const g = Array.from({ length: n }, () => Array(n).fill(null));
    const colocadas = [];
    let ok = true;

    for (const p of ordenadas) {
      const len = p.k.length;
      let puesta = false;

      for (let i = 0; i < 300 && !puesta; i++) {
        const [dr, dc] = pick(dirs);
        const r0 =
          dr === 1
            ? rand(0, n - len)
            : dr === -1
              ? rand(len - 1, n - 1)
              : rand(0, n - 1);
        const c0 =
          dc === 1
            ? rand(0, n - len)
            : dc === -1
              ? rand(len - 1, n - 1)
              : rand(0, n - 1);

        const cells = [];
        let cabe = true;
        for (let j = 0; j < len; j++) {
          const r = r0 + dr * j,
            c = c0 + dc * j;
          if (
            r < 0 ||
            c < 0 ||
            r >= n ||
            c >= n ||
            (g[r][c] && g[r][c] !== p.k[j])
          ) {
            cabe = false;
            break;
          }
          cells.push([r, c]);
        }
        if (!cabe) continue;

        cells.forEach(([r, c], j) => {
          g[r][c] = p.k[j];
        });
        colocadas.push({ ...p, cells });
        puesta = true;
      }
      if (!puesta) {
        ok = false;
        break;
      }
    }

    if (ok) {
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) if (!g[r][c]) g[r][c] = pick(LETRAS);
      return { g, colocadas };
    }
  }
  return null;
}

function dibujarTablero() {
  const n = cfg.n;
  const tab = $("board");
  tab.style.setProperty("--n", String(n));
  celdas = Array.from({ length: n }, () => Array(n));

  const nodos = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const d = el("div", "so-celda", grid[r][c]);
      d.dataset.r = String(r);
      d.dataset.c = String(c);
      celdas[r][c] = d;
      nodos.push(d);
    }
  }
  tab.replaceChildren(...nodos);
  tab.classList.remove("pop-in");
  void tab.offsetWidth;
  tab.classList.add("pop-in");
}

function dibujarListas() {
  const izq = $("lista-izq"),
    der = $("lista-der");
  const mitad = Math.ceil(palabras.length / 2);
  const texto = !cfg.imagenes;
  izq.classList.toggle("so-lista--texto", texto);
  der.classList.toggle("so-lista--texto", texto);

  const crear = (p, i) => {
    let b;
    if (cfg.imagenes) {
      b = el("button", "so-carta pop-in");
      const emoji = el("span", "so-carta-emoji", p.e);
      emoji.setAttribute("aria-hidden", "true");
      b.append(emoji, el("span", "so-carta-nombre", p.t));
    } else {
      b = el("button", "so-chip pop-in", p.t);
    }
    b.type = "button";
    b.style.animationDelay = `${i * 0.05}s`;
    b.setAttribute("aria-label", `Escuchar la palabra ${p.t}`);
    b.addEventListener("click", (ev) => {
      popStars(ev, 3);
      speak(p.t);
    });
    p.el = b;
    return b;
  };

  const nodos = palabras.map(crear);
  izq.replaceChildren(...nodos.slice(0, mitad));
  der.replaceChildren(...nodos.slice(mitad));
}

function actualizarInsignia() {
  $("level-badge").textContent =
    `Palabras ${encontradas} de ${palabras.length}`;
}

function iniciarReloj() {
  clearInterval(timerId);
  tInicio = Date.now();
  tAnterior = tInicio;
  $("timer").textContent = "0:00";
  timerId = setInterval(() => {
    $("timer").textContent = formatear(Date.now() - tInicio);
  }, 500);
}

function celdaEn(e) {
  const d = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest(".so-celda");
  return d ? { r: Number(d.dataset.r), c: Number(d.dataset.c) } : null;
}

function linea(a, b) {
  const dr = b.r - a.r,
    dc = b.c - a.c;
  if (!dr && !dc) return [[a.r, a.c]];

  const idx = ((Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) % 8) + 8) % 8;
  const [sr, sc] = DIR8[idx];
  let len =
    sr && sc
      ? Math.round((Math.abs(dr) + Math.abs(dc)) / 2)
      : Math.max(Math.abs(dr), Math.abs(dc));

  const n = cfg.n;
  while (len > 0) {
    const r = a.r + sr * len,
      c = a.c + sc * len;
    if (r >= 0 && c >= 0 && r < n && c < n) break;
    len--;
  }
  return Array.from({ length: len + 1 }, (_, i) => [
    a.r + sr * i,
    a.c + sc * i,
  ]);
}

function pintarSeleccion(cells) {
  seleccion.forEach(([r, c]) => celdas[r][c].classList.remove("sel"));
  seleccion = cells;
  seleccion.forEach(([r, c]) => celdas[r][c].classList.add("sel"));
}

function limpiarSeleccion() {
  pintarSeleccion([]);
  ancla = null;
}

function evaluar(cells) {
  if (terminado || cells.length < 2) {
    limpiarSeleccion();
    return;
  }

  const texto = cells.map(([r, c]) => grid[r][c]).join("");
  const reves = [...texto].reverse().join("");
  const p = palabras.find((x) => !x.found && (x.k === texto || x.k === reves));

  if (p) {
    acertar(p, cells);
  } else {
    const malas = cells;
    limpiarSeleccion();
    malas.forEach(([r, c]) => {
      const d = celdas[r][c];
      d.classList.remove("mal");
      void d.offsetWidth;
      d.classList.add("mal");
      setTimeout(() => d.classList.remove("mal"), 600);
    });
    const m = pick(retries);
    say(m);
    speak(m.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
  }
}

function acertar(p, cells) {
  p.found = true;
  encontradas++;
  const color = PALETA[(encontradas - 1) % PALETA.length];

  limpiarSeleccion();
  cells.forEach(([r, c]) => {
    const d = celdas[r][c];
    d.classList.add("hall");
    d.style.setProperty("--c", color);
  });
  p.el.classList.add("encontrada");
  actualizarInsignia();

  partida.responder({
    enunciado: `Busca la palabra: ${p.t}`,
    dada: p.t,
    correcta: p.t,
    tiempoMs: Date.now() - tAnterior,
  });
  tAnterior = Date.now();

  popStars(null, 6);
  const praise = pick(praises);
  say(`${praise} ${p.t} ${p.e} 🎉`.trim());
  speak(`${praise} ${p.t}`);

  if (encontradas >= palabras.length) ganar();
}

function configurarTablero() {
  const tab = $("board");

  tab.addEventListener("pointerdown", (e) => {
    if (terminado || (e.pointerType === "mouse" && e.button !== 0)) return;
    const c = celdaEn(e);
    if (!c) return;
    e.preventDefault();
    try {
      tab.setPointerCapture(e.pointerId);
    } catch {}
    arrastre = { id: e.pointerId, start: c, moved: false, cells: [[c.r, c.c]] };
    if (!ancla) pintarSeleccion(arrastre.cells);
  });

  tab.addEventListener("pointermove", (e) => {
    const a = arrastre;
    if (!a || e.pointerId !== a.id) return;
    const c = celdaEn(e);
    if (!c) return;
    if (c.r !== a.start.r || c.c !== a.start.c) a.moved = true;
    if (!a.moved) return;
    a.cells = linea(a.start, c);
    pintarSeleccion(a.cells);
  });

  const soltar = (e, cancelado) => {
    const a = arrastre;
    if (!a || e.pointerId !== a.id) return;
    arrastre = null;
    if (cancelado) {
      limpiarSeleccion();
      return;
    }

    if (a.moved) {
      ancla = null;
      evaluar(a.cells);
      return;
    }

    const c = celdaEn(e) ?? a.start;
    if (!ancla) {
      ancla = c;
      pintarSeleccion([[c.r, c.c]]);
    } else if (ancla.r === c.r && ancla.c === c.c) {
      limpiarSeleccion();
    } else {
      const cells = linea(ancla, c);
      ancla = null;
      evaluar(cells);
    }
  };
  tab.addEventListener("pointerup", (e) => soltar(e, false));
  tab.addEventListener("pointercancel", (e) => soltar(e, true));
}

function nuevaSopa() {
  terminado = false;
  encontradas = 0;
  ancla = null;
  arrastre = null;
  seleccion = [];

  let sopa = null;
  let cantidad = cfg.total;
  while (!sopa && cantidad > 0) {
    const elegidas = shuffle(cfg.pool.filter((p) => clave(p.t).length <= cfg.n))
      .slice(0, cantidad)
      .map((p) => ({ ...p, k: clave(p.t), found: false }));
    sopa = generarSopa(elegidas, cfg.n, cfg.dirs);
    cantidad--;
  }

  grid = sopa.g;
  palabras = sopa.colocadas.map((p) => ({ ...p, found: false }));
  palabras = shuffle(palabras);

  dibujarTablero();
  dibujarListas();
  actualizarInsignia();
  iniciarReloj();

  say("¡Vamos, busca! 🔍");
  speak("Busca las palabras");
}

function repeatQuestion() {
  say("Busca las palabras 🔍");
  speak("Busca las palabras");
}

function ganar() {
  terminado = true;
  tFinal = Date.now() - tInicio;
  clearInterval(timerId);
  $("timer").textContent = formatear(tFinal);
  celebrate();
  speak("¡Encontraste todas las palabras!");
  setTimeout(terminar, 1800);
}

async function terminar() {
  const p = await partida.finalizar();
  const total = palabras.length;
  showEndModal(total, total, p?.puntos ?? null);
  $("end-text").textContent =
    `¡Encontraste las ${total} palabras en ${formatear(tFinal)}!`;
}

function restartGame() {
  $("end-modal").hidden = true;
  partida.iniciar(JUEGO, NIVEL);
  nuevaSopa();
}

if (HAY_SESION && cfg) {
  configurarTablero();
  partida.iniciar(JUEGO, NIVEL);
  nuevaSopa();
}
