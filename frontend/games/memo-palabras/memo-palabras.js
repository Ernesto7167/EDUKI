const JUEGO = "memo-palabras";

const LEVEL_CONFIG = {
  inicial: { filas: 3, cols: 4 },
  basico: { filas: 3, cols: 6 },
  intermedio: { filas: 4, cols: 7 },
  avanzado: { filas: 5, cols: 8 },
};

const PALABRAS = [
  { w: "perro", e: "🐶" },
  { w: "gato", e: "🐱" },
  { w: "taxi", e: "🚕" },
  { w: "casa", e: "🏠" },
  { w: "sol", e: "☀️" },
  { w: "luna", e: "🌙" },
  { w: "flor", e: "🌸" },
  { w: "pez", e: "🐟" },
  { w: "manzana", e: "🍎" },
  { w: "pelota", e: "⚽" },
  { w: "árbol", e: "🌳" },
  { w: "libro", e: "📖" },
  { w: "estrella", e: "⭐" },
  { w: "globo", e: "🎈" },
  { w: "mariposa", e: "🦋" },
  { w: "fresa", e: "🍓" },
  { w: "plátano", e: "🍌" },
  { w: "pollito", e: "🐥" },
  { w: "rana", e: "🐸" },
  { w: "león", e: "🦁" },
  { w: "tortuga", e: "🐢" },
  { w: "helado", e: "🍦" },
  { w: "cohete", e: "🚀" },
  { w: "uvas", e: "🍇" },
  { w: "sandía", e: "🍉" },
  { w: "pulpo", e: "🐙" },
  { w: "elefante", e: "🐘" },
  { w: "caballo", e: "🐴" },
  { w: "vaca", e: "🐮" },
  { w: "tren", e: "🚂" },
  { w: "barco", e: "⛵" },
  { w: "avión", e: "✈️" },
  { w: "bicicleta", e: "🚲" },
  { w: "reloj", e: "⏰" },
];

const DELAY_FALLO = 1100;

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

let pairs = 0,
  found = 0;
let first = null;
let busy = false;
let started = false;
let startTime = 0,
  lastMatch = 0,
  timerId = null;

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function updateBadge() {
  $("level-badge").textContent = `Parejas ${found}/${pairs}`;
}

function startTimer() {
  started = true;
  startTime = Date.now();
  lastMatch = startTime;
  timerId = setInterval(() => {
    $("timer").textContent = formatTime(Date.now() - startTime);
  }, 250);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function newBoard() {
  stopTimer();
  started = false;
  busy = false;
  first = null;
  found = 0;
  pairs = (cfg.filas * cfg.cols) / 2;

  $("question").textContent = `Encuentra las ${pairs} parejas`;
  $("timer").textContent = "0:00";
  updateBadge();

  const elegidas = shuffle(PALABRAS).slice(0, pairs);
  const deck = shuffle(
    elegidas.flatMap((p, i) => [
      { par: i, tipo: "palabra", texto: p.w, palabra: p.w, emoji: p.e },
      { par: i, tipo: "dibujo", texto: p.e, palabra: p.w, emoji: p.e },
    ]),
  );

  const board = $("board");
  board.style.setProperty("--filas", String(cfg.filas));
  board.style.setProperty("--cols", String(cfg.cols));

  board.replaceChildren(
    ...deck.map((c, i) => {
      const b = el("button", "mp-carta pop-in");
      b.type = "button";
      b.dataset.par = String(c.par);
      b.dataset.tipo = c.tipo;
      b.dataset.palabra = c.palabra;
      b.dataset.emoji = c.emoji;
      b.style.animationDelay = `${Math.min(i * 0.02, 0.5)}s`;
      b.style.setProperty("--len", String(Math.max(c.texto.length, 4)));
      b.setAttribute("aria-label", "Carta boca abajo");

      const interior = el("span", "mp-interior");
      const dorso = el("span", "mp-cara mp-dorso", "?");
      const frente = el(
        "span",
        `mp-cara mp-frente${c.tipo === "palabra" ? " es-palabra" : ""}`,
        c.texto,
      );
      dorso.setAttribute("aria-hidden", "true");
      frente.setAttribute("aria-hidden", "true");
      interior.append(dorso, frente);
      b.append(interior);

      b.addEventListener("click", (ev) => flip(ev, b));
      return b;
    }),
  );

  speak(`Encuentra cada palabra con su dibujo`);
}

function flip(ev, card) {
  if (busy || card.classList.contains("volteada")) return;
  if (!started) startTimer();

  card.classList.add("volteada");
  const esPalabra = card.dataset.tipo === "palabra";
  card.setAttribute(
    "aria-label",
    esPalabra
      ? `Palabra ${card.dataset.palabra}`
      : `Dibujo de ${card.dataset.palabra}`,
  );

  if (esPalabra) speak(card.dataset.palabra);

  if (!first) {
    first = card;
    return;
  }

  const a = first;
  first = null;

  if (a.dataset.par === card.dataset.par) {
    a.classList.add("pareja");
    card.classList.add("pareja");
    found++;
    updateBadge();
    popStars(ev);

    const { palabra, emoji } = card.dataset;
    partida.responder({
      enunciado: `Pareja: ${palabra} ${emoji}`,
      dada: palabra,
      correcta: palabra,
      tiempoMs: Date.now() - lastMatch,
    });
    lastMatch = Date.now();

    if (found === pairs) {
      busy = true;
      stopTimer();
      $("timer").textContent = formatTime(Date.now() - startTime);
      celebrate();
      setTimeout(terminar, 1200);
    }
  } else {
    busy = true;
    setTimeout(() => {
      for (const c of [a, card]) {
        c.classList.remove("volteada");
        c.setAttribute("aria-label", "Carta boca abajo");
      }
      busy = false;
    }, DELAY_FALLO);
  }
}

async function terminar() {
  const tiempo = formatTime(Date.now() - startTime);
  const p = await partida.finalizar();

  $("end-text").textContent = `Encontraste las ${pairs} parejas en ${tiempo}.`;
  $("end-puntos").textContent =
    p?.puntos == null ? "" : `🏅 ${p.puntos} puntos`;
  $("end-puntos").hidden = p?.puntos == null;
  $("end-stars").textContent = `⏱️ ${tiempo}`;
  $("end-modal").hidden = false;
  celebrate();
  speak(
    `¡Lo lograste! Encontraste todas las parejas en ${tiempo}. ¡Eres un campeón!`,
  );
}

function restartGame() {
  $("end-modal").hidden = true;
  partida.iniciar(JUEGO, NIVEL);
  newBoard();
}

window.addEventListener("pagehide", stopTimer);

if (HAY_SESION && cfg) {
  partida.iniciar(JUEGO, NIVEL);
  newBoard();
}
