const JUEGO = "restar";
const TOTAL_ROUNDS = 10;

const LEVEL_CONFIG = {
  inicial: { max: 10, min: 1, emoji: true },
  basico: { max: 20, min: 1, emoji: false },
  intermedio: { max: 50, min: 5, emoji: false },
  avanzado: { max: 100, min: 10, emoji: false },
};

const fruits = ["🍎", "🍓", "🍌", "🍇", "🍊", "🍐", "🍒", "🍉"];

const retries = [
  "¡Casi! Resta otra vez 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Prueba con otro número 👆",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

let round = 0,
  score = 0,
  current = null;
let locked = false,
  hadMistake = false;
let answered = false,
  roundStart = 0;
let lastKey = "";
const results = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

function newRound() {
  locked = false;
  hadMistake = false;
  answered = false;
  roundStart = Date.now();

  let a, b, key;
  do {
    a = rand(cfg.min + 1, cfg.max);
    b = rand(cfg.min, a - 1);
    key = `${a}-${b}`;
  } while (key === lastKey);
  lastKey = key;

  current = { a, b, total: a - b, fruit: pick(fruits) };
  current.question = cfg.emoji ? "Quita las frutas" : "Resta los números";
  current.spoken = `${a} menos ${b}`;

  $("question").textContent = current.question;
  $("level-badge").textContent = `Juego ${round + 1} de ${TOTAL_ROUNDS}`;

  drawSub();
  drawOptions();

  renderProgress(results, TOTAL_ROUNDS);
  say("Elige el resultado 👇");
  speak(`${current.question}. ${current.spoken}`);
}

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function drawSub() {
  const { a, b, fruit } = current;

  const signo = el("span", "minus pop-in", "−");
  signo.setAttribute("aria-label", "menos");

  const resultado = el("span", "result");
  resultado.id = "result";
  resultado.hidden = true;

  let partes;
  if (cfg.emoji) {
    const grupo = (n, retraso) => {
      const g = el("div", "grupo-frutas");
      for (let i = 0; i < n; i++) {
        const f = el("span", "item pop-in", fruit);
        f.setAttribute("aria-hidden", "true");
        f.style.animationDelay = `${retraso + i * 0.05}s`;
        f.style.transform = `rotate(${rand(-12, 12)}deg)`;
        g.appendChild(f);
      }
      return g;
    };
    const grupoA = grupo(a, 0);
    grupoA.id = "grupo-a";
    partes = [grupoA, signo, grupo(b, 0.3)];
  } else {
    const nb = el("span", "num num-b pop-in", b);
    nb.style.animationDelay = "0.1s";
    partes = [el("span", "num num-a pop-in", a), signo, nb];
  }

  $("items").replaceChildren(...partes, resultado);
}

function drawOptions() {
  const n = current.total;
  const top = cfg.max - cfg.min;
  const spread = top <= 10 ? 3 : top <= 20 ? 5 : 10;
  const opts = new Set([n]);
  let guard = 0;
  while (opts.size < 4 && guard++ < 200) {
    const v = guard < 80 ? n + rand(-spread, spread) : rand(1, top);
    if (v >= 1 && v <= top) opts.add(v);
  }

  document.querySelectorAll(".opt").forEach((o) => o.remove());
  shuffle([...opts]).forEach((v, i) => {
    const b = el("button", "opt game-btn pop-in");
    b.type = "button";
    b.dataset.pos = String(i);
    b.style.animationDelay = `${0.1 + i * 0.07}s`;
    b.setAttribute("aria-label", String(v));
    b.append(el("span", "opt-num", v), el("span", "opt-raya"));
    b.addEventListener("click", (ev) => chooseAnswer(ev, b, v));
    $("options").appendChild(b);
  });
}

function repeatQuestion() {
  if (!current) return;
  say(`${current.question}: ${current.a} − ${current.b}`);
  speak(`${current.question}. ${current.spoken}`);
}

function registrarPrimerIntento(v) {
  if (answered) return;
  answered = true;
  partida.responder({
    enunciado: `${current.a} - ${current.b} = ?`,
    dada: v,
    correcta: current.total,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseAnswer(e, btn, v) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(v);

  if (v === current.total) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    const r = $("result");
    r.textContent = `= ${current.total}`;
    r.hidden = false;
    r.classList.add("pop-in");

    if (cfg.emoji) {
      const frutasA = [...document.querySelectorAll("#grupo-a .item")];
      frutasA.forEach((it, i) => {
        if (i >= frutasA.length - current.b) it.classList.add("quitada");
        else it.classList.add("happy");
      });
    } else {
      document
        .querySelectorAll("#items .num")
        .forEach((it) => it.classList.add("happy"));
    }

    document.querySelectorAll(".opt").forEach((o) => {
      if (o !== btn) o.classList.add("descartada");
    });
    btn.classList.add("glow", "correcta");

    const praise = pick(praises);
    say(`${praise} ${current.a} − ${current.b} = ${current.total} 🎉`);
    speak(
      `${praise} ${current.a} menos ${current.b} es igual a ${current.total}`,
    );
    celebrate();

    setTimeout(() => {
      round++;
      if (round >= TOTAL_ROUNDS) terminar();
      else newRound();
    }, 3000);
  } else {
    hadMistake = true;
    btn.classList.remove("pop-in");
    btn.classList.add("shake", "descartada");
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
  lastKey = "";
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}

if (HAY_SESION && cfg) {
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}
