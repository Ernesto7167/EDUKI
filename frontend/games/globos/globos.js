const JUEGO = "globos";
const TOTAL_ROUNDS = 10;
const BALLOON_COUNT = 6;

const LEVEL_CONFIG = {
  inicial: { min: 1, max: 20, spread: 4 },
  basico: { min: 20, max: 40, spread: 5 },
  intermedio: { min: 40, max: 60, spread: 6 },
  avanzado: { min: 60, max: 100, spread: 10 },
};

const colors = [
  ["#EF4444", "#B91C1C"],
  ["#FBBF24", "#D97706"],
  ["#84CC16", "#4D7C0F"],
  ["#FB923C", "#C2410C"],
  ["#A78BFA", "#6D28D9"],
  ["#38BDF8", "#0369A1"],
];

const retries = [
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Casi! Prueba con otro globo 🤔",
  "¡Tú puedes! Busca el número 👀",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

const UNIDADES = [
  "cero",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
  "once",
  "doce",
  "trece",
  "catorce",
  "quince",
  "dieciséis",
  "diecisiete",
  "dieciocho",
  "diecinueve",
  "veinte",
  "veintiuno",
  "veintidós",
  "veintitrés",
  "veinticuatro",
  "veinticinco",
  "veintiséis",
  "veintisiete",
  "veintiocho",
  "veintinueve",
];
const DECENAS = {
  3: "treinta",
  4: "cuarenta",
  5: "cincuenta",
  6: "sesenta",
  7: "setenta",
  8: "ochenta",
  9: "noventa",
};

function numeroEnPalabras(n) {
  if (n === 100) return "cien";
  if (n < 30) return UNIDADES[n];
  const d = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${DECENAS[d]} y ${UNIDADES[u]}` : DECENAS[d];
}

let round = 0,
  score = 0,
  current = null;
let locked = false,
  hadMistake = false;
let answered = false,
  roundStart = 0;
let lastTarget = -1;
const results = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

let audioCtx;
function popSound() {
  try {
    audioCtx =
      audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const len = audioCtx.sampleRate * 0.15;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++)
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.start();
  } catch {}
}

function balloonSVG(num, [c1, c2]) {
  const size = num >= 100 ? 40 : num >= 10 ? 56 : 70;
  return `
    <svg viewBox="0 0 120 260" class="globo-svg" aria-hidden="true">
      <path d="M60 148 C 50 185, 70 215, 60 255" stroke="#2B2D42" stroke-width="2" fill="none"/>
      <ellipse cx="60" cy="68" rx="52" ry="62" fill="${c1}"/>
      <path d="M60 130 C 30 125, 8 95, 10 62 C 12 25, 40 6, 60 6 C 80 6, 108 25, 110 62 C 112 95, 90 125, 60 130Z" fill="${c2}" opacity="0.18"/>
      <ellipse cx="34" cy="34" rx="9" ry="14" fill="#fff" opacity="0.65" transform="rotate(25 34 34)"/>
      <polygon points="60,128 48,146 72,146" fill="${c2}"/>
      <path d="M60 144 L 44 152 L 52 142 Z M60 144 L 76 152 L 68 142 Z" fill="#2B2D42"/>
      <text x="60" y="88" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="${size}" fill="#fff" stroke="${c2}" stroke-width="1.5" paint-order="stroke">${num}</text>
    </svg>`;
}

function newRound() {
  locked = false;
  hadMistake = false;
  answered = false;
  roundStart = Date.now();

  let target;
  do {
    target = rand(cfg.min, cfg.max);
  } while (target === lastTarget);
  lastTarget = target;

  const words = numeroEnPalabras(target);
  current = { target, words };
  current.question = `Explota el globo con el número ${words}`;

  $("question").textContent = current.question;
  $("level-badge").textContent = `Juego ${round + 1} de ${TOTAL_ROUNDS}`;

  const nums = new Set([target]);
  let guard = 0;
  while (nums.size < BALLOON_COUNT && guard++ < 300) {
    const v =
      guard < 100
        ? target + rand(-cfg.spread, cfg.spread)
        : rand(cfg.min, cfg.max);
    if (v >= cfg.min && v <= cfg.max) nums.add(v);
  }
  const list = shuffle([...nums]);
  const cols = shuffle(colors);

  const box = $("items");
  box.replaceChildren();
  list.forEach((v, i) => {
    const wrap = document.createElement("div");
    wrap.className = "balloon-wrap";
    wrap.style.animationDelay = `${-i * 0.8}s`;

    const b = document.createElement("button");
    b.type = "button";
    b.className = "balloon enter";
    b.style.animationDelay = `${i * 0.12}s`;
    b.setAttribute("aria-label", `Globo ${v}`);
    b.innerHTML = balloonSVG(v, cols[i]);
    b.addEventListener("click", (ev) => chooseBalloon(ev, b, v));

    wrap.appendChild(b);
    box.appendChild(wrap);
  });

  renderProgress(results, TOTAL_ROUNDS);
  say("¡Toca el globo correcto! 🎈");
  speak(current.question);
}

function repeatQuestion() {
  if (!current) return;
  say(current.question);
  speak(current.question);
}

function registrarPrimerIntento(v) {
  if (answered) return;
  answered = true;
  partida.responder({
    enunciado: `Explota el globo con el número ${current.words} (${current.target})`,
    dada: v,
    correcta: current.target,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseBalloon(e, btn, v) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(v);

  if (v === current.target) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    popSound();
    btn.classList.remove("enter");
    btn.classList.add("burst");
    celebrate();

    document.querySelectorAll(".balloon").forEach((b) => {
      if (b !== btn) b.style.opacity = "0.35";
      b.disabled = true;
    });

    const praise = pick(praises);
    say(`${praise} Era el ${current.target} 🎉`);
    speak(`${praise} Era el ${current.words}`);

    setTimeout(() => {
      round++;
      if (round >= TOTAL_ROUNDS) terminar();
      else newRound();
    }, 2400);
  } else {
    hadMistake = true;
    btn.classList.remove("enter");
    btn.classList.add("shake");
    btn.style.opacity = "0.45";
    btn.disabled = true;
    setTimeout(() => btn.classList.remove("shake"), 600);
    const m = pick(retries);
    say(m);
    speak(m.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
  }
}

async function terminar() {
  const p = await partida.finalizar();
  showEndModal(score, TOTAL_ROUNDS, p?.puntos ?? null);
}

function restartGame() {
  $("end-modal").hidden = true;
  round = 0;
  score = 0;
  results.length = 0;
  lastTarget = -1;
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}

if (HAY_SESION && cfg) {
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}
