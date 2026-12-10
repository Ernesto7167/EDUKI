const JUEGO = "cuantos";
const TOTAL_ROUNDS = 10;
const MIN_COUNT = 3;
const MAX_COUNT = 10;
const OPT_MAX = 10;

const things = [
  { e: "🍓", s: "fresa", p: "fresas", g: "f" },
  { e: "🍎", s: "manzana", p: "manzanas", g: "f" },
  { e: "⭐", s: "estrella", p: "estrellas", g: "f" },
  { e: "🐟", s: "pez", p: "peces", g: "m" },
  { e: "🎈", s: "globo", p: "globos", g: "m" },
  { e: "🐥", s: "pollito", p: "pollitos", g: "m" },
  { e: "🍌", s: "plátano", p: "plátanos", g: "m" },
  { e: "🦋", s: "mariposa", p: "mariposas", g: "f" },
  { e: "🚗", s: "carro", p: "carros", g: "m" },
  { e: "🌸", s: "flor", p: "flores", g: "f" },
];
const retries = [
  "¡Casi! Cuenta otra vez 👆",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Prueba con otro número 🤔",
];

let round = 0,
  score = 0,
  current = null;
let locked = false,
  hadMistake = false,
  counted = 0;
let answered = false,
  roundStart = 0;
let lastThing = -1,
  lastCount = -1;
const results = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

function newRound() {
  locked = false;
  hadMistake = false;
  answered = false;
  counted = 0;
  roundStart = Date.now();

  let ti, n;
  do {
    ti = rand(0, things.length - 1);
  } while (ti === lastThing);
  do {
    n = rand(MIN_COUNT, MAX_COUNT);
  } while (n === lastCount);
  lastThing = ti;
  lastCount = n;
  const t = things[ti];
  current = { t, n };

  const q = t.g === "f" ? "¿Cuántas" : "¿Cuántos";
  current.question = `${q} ${t.p} hay?`;
  $("question").textContent = current.question;
  $("level-badge").textContent = `Juego ${round + 1} de ${TOTAL_ROUNDS}`;

  const box = $("items");
  box.replaceChildren();
  for (let i = 0; i < n; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "item pop-in";
    b.style.transform = `rotate(${rand(-14, 14)}deg)`;
    b.style.marginTop = `${rand(0, 22)}px`;
    b.style.animationDelay = `${i * 0.05}s`;
    b.setAttribute("aria-label", t.s);

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.hidden = true;
    b.append(document.createTextNode(t.e), badge);

    b.addEventListener("click", (ev) => countItem(ev, b));
    box.appendChild(b);
  }

  const opts = new Set([n]);
  let guard = 0;
  while (opts.size < 4 && guard++ < 100) {
    const v = guard < 40 ? n + rand(-3, 3) : rand(1, OPT_MAX);
    if (v >= 1 && v <= OPT_MAX) opts.add(v);
  }

  document.querySelectorAll(".opt").forEach((o) => o.remove());
  shuffle([...opts]).forEach((v, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opt game-btn pop-in";
    b.dataset.pos = String(i);
    b.style.animationDelay = `${0.1 + i * 0.07}s`;
    b.setAttribute("aria-label", String(v));

    const num = document.createElement("span");
    num.className = "opt-num";
    num.textContent = v;
    const raya = document.createElement("span");
    raya.className = "opt-raya";
    b.append(num, raya);

    b.addEventListener("click", (ev) => chooseAnswer(ev, b, v));
    $("options").appendChild(b);
  });

  renderProgress(results, TOTAL_ROUNDS);
  say("¡Cuenta y elige el número! 👇");
  setTimeout(() => speak(current.question), 300);
  speak(current.question);
}

function countItem(e, el) {
  const badge = el.querySelector(".badge");
  if (!badge.hidden) return;
  counted++;
  badge.textContent = counted;
  badge.hidden = false;
  badge.classList.add("pop-in");
  popStars(e);
  speak(String(counted));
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
    enunciado: `${current.question} ${current.t.e.repeat(current.n)}`,
    dada: v,
    correcta: current.n,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseAnswer(e, btn, v) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(v);

  if (v === current.n) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    document.querySelectorAll("#items .item").forEach((it, i) => {
      const b = it.querySelector(".badge");
      b.textContent = i + 1;
      b.hidden = false;
      it.classList.add("happy");
    });
    document.querySelectorAll(".opt").forEach((o) => {
      if (o !== btn) o.classList.add("descartada");
    });
    btn.classList.add("glow", "correcta");

    const word = current.n === 1 ? current.t.s : current.t.p;
    const msg = `${pick(praises)} Hay ${current.n} ${word} `;
    say(msg);
    celebrate();

    Promise.all([speak(msg), esperar(1800)]).then(() => {
      round++;
      if (round >= TOTAL_ROUNDS) terminar();
      else newRound();
    });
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
  lastThing = -1;
  lastCount = -1;
  partida.iniciar(JUEGO);
  newRound();
}

if (HAY_SESION) {
  partida.iniciar(JUEGO);
  newRound();
}
