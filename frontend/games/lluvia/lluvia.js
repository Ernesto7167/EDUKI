const JUEGO = "lluvia";
const TOTAL_DROPS = 10;

const LEVEL_CONFIG = {
  inicial: { tablas: [1, 3], bMax: 10, mezcla: true, caida: 16, cada: 4.2 },
  basico: { tablas: [4, 6], bMax: 10, mezcla: false, caida: 15, cada: 4.0 },
  intermedio: { tablas: [7, 9], bMax: 10, mezcla: false, caida: 14, cada: 3.8 },
  avanzado: { tablas: [10, 12], bMax: 12, mezcla: false, caida: 14, cada: 3.6 },
};

const misses = [
  "¡Ay, cayó una gota! 💦 ¡La próxima la detienes!",
  "¡Splash! 💦 ¡Tú puedes!",
  "¡Casi! Escribe más rápido ✍️",
];
const retries = [
  "¡Casi! Prueba otra vez 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Ese número no es! Mira bien 👀",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

const campo = $("campo");
const entrada = $("respuesta");

let drops = [];
const results = [];
let score = 0,
  spawned = 0,
  spawnTimer = 0;
let running = false,
  rafId = 0,
  lastTs = 0;
let lastKey = "",
  lastLeft = false,
  idleTimer = 0;

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

function el(tag, clase) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  return e;
}

function generar() {
  const tipo = cfg.mezcla ? pick(["suma", "resta", "mult"]) : "mult";

  if (tipo === "suma") {
    const a = rand(1, 9),
      b = rand(1, 10 - a);
    return {
      key: `${a}+${b}`,
      texto: `${a} + ${b}`,
      hablado: `${a} más ${b}`,
      answer: a + b,
    };
  }
  if (tipo === "resta") {
    const a = rand(2, 10),
      b = rand(1, a - 1);
    return {
      key: `${a}-${b}`,
      texto: `${a} − ${b}`,
      hablado: `${a} menos ${b}`,
      answer: a - b,
    };
  }
  const t = rand(cfg.tablas[0], cfg.tablas[1]);
  const m = rand(1, cfg.bMax);
  const [x, y] = Math.random() < 0.5 ? [t, m] : [m, t];
  return {
    key: `${x}x${y}`,
    texto: `${x} × ${y}`,
    hablado: `${x} por ${y}`,
    answer: x * y,
  };
}

function nuevaOperacion() {
  for (let i = 0; i < 40; i++) {
    const op = generar();
    const repetida = op.key === lastKey || drops.some((d) => d.key === op.key);
    const mismoResultado = drops.some((d) => d.answer === op.answer);
    if (!repetida && (!mismoResultado || i >= 25)) return op;
  }
  return generar();
}

const FORMA =
  "M50 4 C50 4 10 52 10 82 C10 106 28 124 50 124 C72 124 90 106 90 82 C90 52 50 4 50 4 Z";

function crearGota(op) {
  const g = el("div", "gota");
  g.setAttribute("aria-hidden", "true");
  const len = op.texto.length;
  const fs = len <= 5 ? 24 : len === 6 ? 21 : 18;
  g.innerHTML = `
    <div class="gota-cuerpo">
      <svg viewBox="0 0 100 130" aria-hidden="true">
        <path d="${FORMA}" fill="url(#gota-grad)" stroke="#0c4a8a" stroke-width="3" />
        <path d="M26 84 C26 68 31 58 38 48" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" />
        <text class="gota-texto" x="50" y="88" font-size="${fs}">${op.texto}</text>
      </svg>
    </div>`;
  return g;
}

function elegirX(w, W) {
  let x = 0;
  for (let i = 0; i < 20; i++) {
    const izquierda = i === 0 ? !lastLeft : Math.random() < 0.5;
    const f = izquierda
      ? 0.04 + Math.random() * 0.32
      : 0.64 + Math.random() * 0.32;
    x = Math.min(Math.max(f * W - w / 2, 0), Math.max(W - w, 0));
    const choca = drops.some(
      (o) => o.y < o.h * 1.3 && Math.abs(o.x - x) < w * 1.1,
    );
    if (!choca) {
      lastLeft = izquierda;
      return x;
    }
  }
  return x;
}

function mover(d) {
  d.el.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`;
}

function crearGotaNueva() {
  const op = nuevaOperacion();
  lastKey = op.key;
  spawned++;

  const nodo = crearGota(op);
  campo.appendChild(nodo);

  const d = {
    el: nodo,
    key: op.key,
    question: `${op.texto} = ?`,
    spoken: op.hablado,
    answer: op.answer,
    w: nodo.offsetWidth,
    h: nodo.offsetHeight,
    x: 0,
    y: 0,
    born: Date.now(),
  };
  d.x = elegirX(d.w, campo.clientWidth);
  d.y = -d.h;
  mover(d);
  drops.push(d);
}

function actualizarInsignia() {
  $("level-badge").textContent =
    `Gotas ${Math.min(results.length + 1, TOTAL_DROPS)} de ${TOTAL_DROPS}`;
}

function resolver(d, acerto, escrito) {
  drops.splice(drops.indexOf(d), 1);

  partida.responder({
    enunciado: d.question,
    dada: acerto ? escrito : "",
    correcta: d.answer,
    tiempoMs: Date.now() - d.born,
  });

  results.push(acerto);
  if (acerto) score++;
  renderProgress(results, TOTAL_DROPS);
  actualizarInsignia();

  d.el.classList.add(acerto ? "gota--explota" : "gota--splash");
  setTimeout(() => d.el.remove(), 550);

  if (results.length >= TOTAL_DROPS) {
    running = false;
    cancelAnimationFrame(rafId);
    setTimeout(terminar, 900);
  }
}

function enviar(valor, manual) {
  const n = Number(valor);
  const coinciden = drops
    .filter((d) => d.answer === n)
    .sort((a, b) => b.y - a.y);

  if (coinciden.length) {
    const d = coinciden[0];
    entrada.value = "";
    popStars(null, 6);
    resolver(d, true, valor);
    const alabanza = pick(praises);
    say(`${alabanza} ${d.question.replace("?", n)} 🎉`);
    speak(alabanza);
  } else if (manual) {
    entrada.value = "";
    const caja = entrada.closest(".ll-caja");
    caja.classList.remove("shake");
    void caja.offsetWidth;
    caja.classList.add("shake");
    setTimeout(() => caja.classList.remove("shake"), 600);
    const m = pick(retries);
    say(m);
    speak(m.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
  }
}

entrada.addEventListener("input", () => {
  entrada.value = entrada.value.replace(/\D/g, "").slice(0, 3);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    entrada.value = "";
  }, 3000);

  const v = entrada.value;
  if (!v || !running) return;

  const s = String(Number(v));
  const hay = drops.some((d) => d.answer === Number(v));
  const ambiguo = drops.some(
    (d) => String(d.answer).length > s.length && String(d.answer).startsWith(s),
  );
  if (hay && !ambiguo) enviar(v, false);
});

entrada.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  if (running && entrada.value) enviar(entrada.value, true);
});

campo.addEventListener("pointerdown", () => entrada.focus());

function repeatQuestion() {
  if (!running || !drops.length) return;
  const d = drops.reduce((a, b) => (b.y > a.y ? b : a));
  say(`${d.question}`);
  speak(d.spoken);
  entrada.focus();
}

function tick(ts) {
  if (!running) return;
  const dt = Math.min((ts - lastTs) / 1000, 0.1);
  lastTs = ts;

  const H = campo.clientHeight;
  if (H > 0) {
    spawnTimer -= dt;
    if (spawned < TOTAL_DROPS) {
      if (!drops.length) spawnTimer = Math.min(spawnTimer, 0.3);
      if (spawnTimer <= 0) {
        crearGotaNueva();
        spawnTimer = cfg.cada;
      }
    }

    const velocidad = H / cfg.caida;
    for (const d of [...drops]) {
      d.y += velocidad * dt;
      if (d.y + d.h >= H) {
        d.y = H - d.h;
        mover(d);
        resolver(d, false);
        const m = pick(misses);
        say(m);
        speak(m.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
      } else {
        mover(d);
      }
    }
  }

  if (running) rafId = requestAnimationFrame(tick);
}

function empezar() {
  campo.querySelectorAll(".gota").forEach((g) => g.remove());
  drops = [];
  results.length = 0;
  score = 0;
  spawned = 0;
  spawnTimer = 0.6;
  lastKey = "";
  entrada.value = "";

  renderProgress(results, TOTAL_DROPS);
  actualizarInsignia();
  say("¡Escribe el resultado y detén las gotas! 💧");
  speak("¡Detén las gotas! Escribe el resultado.");

  running = true;
  cancelAnimationFrame(rafId);
  lastTs = performance.now();
  rafId = requestAnimationFrame(tick);
  entrada.focus();
}

async function terminar() {
  const p = await partida.finalizar();
  showEndModal(score, TOTAL_DROPS, p?.puntos ?? null);
}

function restartGame() {
  $("end-modal").hidden = true;
  partida.iniciar(JUEGO, NIVEL);
  empezar();
}

if (HAY_SESION && cfg) {
  partida.iniciar(JUEGO, NIVEL);
  empezar();
}
