const JUEGO = "dividir";
const SIGNO = "÷";

const LEVEL_CONFIG = {
  inicial: {
    mode: "emoji",
    rounds: 10,
    dMin: 2,
    dMax: 4,
    qMin: 1,
    qMax: 5,
    maxTotal: 20,
  },
  basico: {
    mode: "num",
    rounds: 10,
    dMin: 2,
    dMax: 6,
    qMin: 2,
    qMax: 10,
    maxTotal: 60,
  },
  intermedio: {
    mode: "num",
    rounds: 10,
    dMin: 2,
    dMax: 9,
    qMin: 10,
    qMax: 60,
    maxTotal: 999,
  },
  avanzado: {
    mode: "reto",
    rounds: 5,
    dMin: 2,
    dMax: 9,
    qMin: 11,
    qMax: 99,
    maxTotal: 999,
  },
};

const OBJETOS = [
  { e: "🍎", s: "manzana", p: "manzanas", g: "f" },
  { e: "🍓", s: "fresa", p: "fresas", g: "f" },
  { e: "🍪", s: "galleta", p: "galletas", g: "f" },
  { e: "🍌", s: "plátano", p: "plátanos", g: "m" },
  { e: "⚽", s: "pelota", p: "pelotas", g: "f" },
  { e: "🍬", s: "caramelo", p: "caramelos", g: "m" },
  { e: "🌸", s: "flor", p: "flores", g: "f" },
  { e: "⭐", s: "estrella", p: "estrellas", g: "f" },
];

const DESTINOS = [
  { e: "🧒", s: "niño", p: "niños" },
  { e: "🧺", s: "canasta", p: "canastas" },
  { e: "🍽️", s: "plato", p: "platos" },
  { e: "📦", s: "caja", p: "cajas" },
];

const RETOS = [
  {
    e: "✏️",
    texto: (t, d) =>
      `Una escuela tiene ${t} lápices y quiere repartirlos por igual entre ${d} salones.`,
    pregunta: "¿Cuántos lápices recibirá cada salón?",
  },
  {
    e: "🍪",
    texto: (t, d) =>
      `Una panadería hizo ${t} galletas y las empaca en ${d} cajas con la misma cantidad.`,
    pregunta: "¿Cuántas galletas lleva cada caja?",
  },
  {
    e: "📚",
    texto: (t, d) =>
      `La biblioteca tiene ${t} libros y los acomoda por igual en ${d} estantes.`,
    pregunta: "¿Cuántos libros hay en cada estante?",
  },
  {
    e: "🌷",
    texto: (t, d) =>
      `Un jardinero tiene ${t} flores y las pone en ${d} floreros con la misma cantidad.`,
    pregunta: "¿Cuántas flores lleva cada florero?",
  },
  {
    e: "🍬",
    texto: (t, d) =>
      `Una maestra tiene ${t} caramelos y los reparte por igual entre ${d} niños.`,
    pregunta: "¿Cuántos caramelos recibe cada niño?",
  },
  {
    e: "🍎",
    texto: (t, d) =>
      `Un granjero cosechó ${t} manzanas y las guarda por igual en ${d} canastas.`,
    pregunta: "¿Cuántas manzanas hay en cada canasta?",
  },
  {
    e: "🪑",
    texto: (t, d) =>
      `En el teatro hay ${t} sillas repartidas en ${d} filas iguales.`,
    pregunta: "¿Cuántas sillas hay en cada fila?",
  },
  {
    e: "⚽",
    texto: (t, d) =>
      `Un club tiene ${t} pelotas y las divide por igual entre ${d} equipos.`,
    pregunta: "¿Cuántas pelotas recibe cada equipo?",
  },
];

const retries = [
  "¡Casi! Divide otra vez 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Prueba con otro número 👆",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");
const TOTAL_ROUNDS = cfg ? cfg.rounds : 10;

let round = 0,
  score = 0,
  current = null;
let locked = false,
  hadMistake = false;
let answered = false,
  roundStart = 0;
let lastKey = "";
let retos = shuffle(RETOS);
const results = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function newRound() {
  locked = false;
  hadMistake = false;
  answered = false;
  roundStart = Date.now();

  let d, q, key;
  do {
    d = rand(cfg.dMin, cfg.dMax);
    const qTop = Math.max(
      cfg.qMin,
      Math.min(cfg.qMax, Math.floor(cfg.maxTotal / d)),
    );
    q = rand(cfg.qMin, qTop);
    key = `${d}|${q}`;
  } while (key === lastKey);
  lastKey = key;

  current = { d, q, total: d * q };

  if (cfg.mode === "emoji") {
    const obj = pick(OBJETOS);
    const dest = pick(DESTINOS);
    Object.assign(current, { obj, dest });
    current.title = "Reparte la misma cantidad";
    current.enunciado = `Reparte ${current.total} ${obj.p} entre ${d} ${dest.p}`;
    current.ask = `¿${obj.g === "f" ? "Cuántas" : "Cuántos"} ${obj.p} recibe cada ${dest.s}? ${obj.e}`;
    current.spoken = `Reparte ${current.total} ${obj.p} entre ${d} ${dest.p}. ${current.ask}`;
  } else if (cfg.mode === "num") {
    current.title = "Divide los números";
    current.enunciado = `${current.total} ${SIGNO} ${d} = ?`;
    current.ask = "Elige el resultado 👇";
    current.spoken = `${current.total} entre ${d}`;
  } else {
    const r = retos[round % retos.length];
    current.reto = r;
    current.texto = r.texto(current.total, d);
    current.title = "Resuelve el reto";
    current.enunciado = `${current.texto} ${r.pregunta}`.slice(0, 200);
    current.ask = r.pregunta;
    current.spoken = `${current.texto} ${r.pregunta}`;
  }

  $("question").textContent = current.title;
  $("level-badge").textContent =
    cfg.mode === "reto"
      ? `Reto ${round + 1} de ${TOTAL_ROUNDS}`
      : `Juego ${round + 1} de ${TOTAL_ROUNDS}`;

  drawDivision();
  drawOptions();

  renderProgress(results, TOTAL_ROUNDS);
  say(current.ask);
  speak(current.spoken.replace(/[^\p{L}\p{N}¡!¿?.,: ]/gu, ""));
}

function drawDivision() {
  const { total, d, q } = current;

  if (cfg.mode === "reto") {
    const tarjeta = el("div", "di-reto pop-in");
    const texto = el(
      "p",
      "di-reto-texto",
      `${current.texto}\n\n${current.ask}`,
    );
    const icono = el("div", "di-reto-icono", current.reto.e);
    icono.setAttribute("aria-hidden", "true");
    tarjeta.append(texto, icono);
    $("items").replaceChildren(tarjeta);
    return;
  }

  const signo = el("span", "signo pop-in", SIGNO);
  signo.setAttribute("aria-label", "entre");

  const resultado = el("span", "result");
  resultado.id = "result";
  resultado.hidden = true;

  let partes;
  if (cfg.mode === "emoji") {
    const grupo = (n, emoji, clase, retraso) => {
      const g = el("div", "grupo-frutas");
      for (let i = 0; i < n; i++) {
        const f = el("span", `${clase} pop-in`, emoji);
        f.setAttribute("aria-hidden", "true");
        f.style.animationDelay = `${retraso + i * 0.05}s`;
        f.style.transform = `rotate(${rand(-12, 12)}deg)`;
        g.appendChild(f);
      }
      return g;
    };
    partes = [
      grupo(total, current.obj.e, "item", 0),
      signo,
      grupo(d, current.dest.e, "item dest", 0.3),
    ];
  } else {
    const na = el("span", "num num-a pop-in", total);
    const nb = el("span", "num num-b pop-in", d);
    nb.style.animationDelay = "0.1s";
    partes = [na, signo, nb];
  }

  $("items").replaceChildren(...partes, resultado);
}

function drawOptions() {
  const n = current.q;
  const spread = n <= 10 ? 3 : n <= 30 ? 5 : 10;
  const tope = Math.max(n + spread, 10);
  const opts = new Set([n]);
  let guard = 0;
  while (opts.size < 4 && guard++ < 200) {
    const v = guard < 80 ? n + rand(-spread, spread) : rand(1, tope * 2);
    if (v >= 1) opts.add(v);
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
  say(current.ask);
  speak(current.spoken.replace(/[^\p{L}\p{N}¡!¿?.,: ]/gu, ""));
}

function registrarPrimerIntento(v) {
  if (answered) return;
  answered = true;
  partida.responder({
    enunciado: current.enunciado,
    dada: v,
    correcta: current.q,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseAnswer(e, btn, v) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(v);

  if (v === current.q) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    const r = $("result");
    if (r) {
      r.textContent = `= ${current.q}`;
      r.hidden = false;
      r.classList.add("pop-in");
    }
    document
      .querySelectorAll("#items .item, #items .num, #items .di-reto-icono")
      .forEach((it) => it.classList.add("happy"));

    document.querySelectorAll(".opt").forEach((o) => {
      if (o !== btn) o.classList.add("descartada");
    });
    btn.classList.add("glow", "correcta");

    const praise = pick(praises);
    let msg, voz;
    if (cfg.mode === "emoji") {
      msg = `${praise} ${current.total} ÷ ${current.d} = ${current.q} 🎉`;
      voz = `${praise} Cada ${current.dest.s} recibe ${current.q}`;
    } else if (cfg.mode === "num") {
      msg = `${praise} ${current.total} ÷ ${current.d} = ${current.q} 🎉`;
      voz = `${praise} ${current.total} entre ${current.d} es igual a ${current.q}`;
    } else {
      msg = `${praise} La respuesta es ${current.q} 🎉`;
      voz = `${praise} La respuesta es ${current.q}`;
    }
    say(msg);
    speak(voz);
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
  retos = shuffle(RETOS);
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}

if (HAY_SESION && cfg) {
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}
