const JUEGO = "memoria";

const LEVEL_CONFIG = {
  inicial: { filas: 4, cols: 4 },
  basico: { filas: 4, cols: 6 },
  intermedio: { filas: 4, cols: 9 },
  avanzado: { filas: 6, cols: 8 },
};

const EMOJIS = [
  "🐶",
  "🚕",
  "🍎",
  "🐱",
  "⭐",
  "🎈",
  "🦋",
  "🍓",
  "🐟",
  "🐥",
  "🍌",
  "🌸",
  "🐸",
  "🐼",
  "🦁",
  "🍉",
  "🚀",
  "⚽",
  "🌈",
  "🐢",
  "🍪",
  "🎸",
  "🐙",
  "🦄",
  "🍇",
  "🐘",
];

const DELAY_FALLO = 900;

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

  const set = shuffle(EMOJIS).slice(0, pairs);
  const deck = shuffle([...set, ...set]);

  const board = $("board");
  board.style.setProperty("--filas", String(cfg.filas));
  board.style.setProperty("--cols", String(cfg.cols));

  board.replaceChildren(
    ...deck.map((emoji, i) => {
      const b = el("button", "mem-carta pop-in");
      b.type = "button";
      b.dataset.emoji = emoji;
      b.style.animationDelay = `${Math.min(i * 0.02, 0.5)}s`;
      b.setAttribute("aria-label", "Carta boca abajo");

      const interior = el("span", "mem-interior");
      const dorso = el("span", "mem-cara mem-dorso", "?");
      const frente = el("span", "mem-cara mem-frente", emoji);
      dorso.setAttribute("aria-hidden", "true");
      frente.setAttribute("aria-hidden", "true");
      interior.append(dorso, frente);
      b.append(interior);

      b.addEventListener("click", (ev) => flip(ev, b));
      return b;
    }),
  );

  speak(`Encuentra las ${pairs} parejas`);
}

function flip(ev, card) {
  if (busy || card.classList.contains("volteada")) return;
  if (!started) startTimer();

  card.classList.add("volteada");
  card.setAttribute("aria-label", `Carta ${card.dataset.emoji}`);

  if (!first) {
    first = card;
    return;
  }

  const a = first;
  first = null;

  if (a.dataset.emoji === card.dataset.emoji) {
    a.classList.add("pareja");
    card.classList.add("pareja");
    found++;
    updateBadge();
    popStars(ev);

    const emoji = card.dataset.emoji;
    partida.responder({
      enunciado: `Pareja: ${emoji}`,
      dada: emoji,
      correcta: emoji,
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
