const JUEGO = "dibujo";
const TOTAL_ROUNDS = 10;
const SHUFFLE = true;

const words = [
  { w: "Abeja", e: "🐝" },
  { w: "Ballena", e: "🐋" },
  { w: "Conejo", e: "🐰" },
  { w: "Dado", e: "🎲" },
  { w: "Estrella", e: "⭐" },
  { w: "Fresa", e: "🍓" },
  { w: "Gato", e: "🐱" },
  { w: "Helado", e: "🍦" },
  { w: "Iglesia", e: "⛪" },
  { w: "Jirafa", e: "🦒" },
  { w: "Koala", e: "🐨" },
  { w: "Luna", e: "🌙" },
  { w: "Manzana", e: "🍎" },
  { w: "Naranja", e: "🍊" },
  { w: "Araña", e: "🕷️" },
  { w: "Oso", e: "🐻" },
  { w: "Perro", e: "🐶" },
  { w: "Queso", e: "🧀" },
  { w: "Reloj", e: "⏰" },
  { w: "Sol", e: "☀️" },
  { w: "Tomate", e: "🍅" },
  { w: "Uva", e: "🍇" },
  { w: "Vaca", e: "🐮" },
  { w: "Wifi", e: "🛜" },
  { w: "Taxi", e: "🚕" },
  { w: "Yoyo", e: "🪀" },
  { w: "Zanahoria", e: "🥕" },
];

const retries = [
  "¡Casi! Piensa otra vez 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Prueba con otro dibujo 👆",
];

let round = 0,
  score = 0,
  current = null;
let locked = false,
  hadMistake = false;
let answered = false,
  roundStart = 0;
let deck = [];
const results = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repeatQuestion);

const nuevaBaraja = () =>
  (SHUFFLE ? shuffle(words) : [...words]).slice(0, TOTAL_ROUNDS);

function newRound() {
  locked = false;
  hadMistake = false;
  answered = false;
  roundStart = Date.now();

  const item = deck[round];
  current = { item, question: "¿Cuál es el dibujo?" };

  $("question").textContent = current.question;
  $("level-badge").textContent = `Juego ${round + 1} de ${TOTAL_ROUNDS}`;

  const palabra = document.createElement("button");
  palabra.type = "button";
  palabra.id = "word";
  palabra.className = "palabra pop-in";
  palabra.textContent = item.w.toLowerCase();
  palabra.setAttribute("aria-label", `Escuchar la palabra ${item.w}`);
  palabra.addEventListener("click", (ev) => {
    popStars(ev);
    speak(item.w);
  });
  $("items").replaceChildren(palabra);

  const otros = shuffle(words.filter((x) => x.w !== item.w)).slice(0, 3);
  document.querySelectorAll(".opt").forEach((o) => o.remove());
  shuffle([item, ...otros]).forEach((opt, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opt game-btn pop-in";
    b.dataset.pos = String(i);
    b.style.animationDelay = `${0.1 + i * 0.07}s`;
    b.setAttribute("aria-label", "Dibujo");

    const emoji = document.createElement("span");
    emoji.className = "opt-emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = opt.e;
    b.append(emoji);

    b.addEventListener("click", (ev) => chooseAnswer(ev, b, opt));
    $("options").appendChild(b);
  });

  renderProgress(results, TOTAL_ROUNDS);
  say("Piensa y elige un dibujo 👇");
  speak(`${current.question} ${item.w}`);
}

function repeatQuestion() {
  if (!current) return;
  say(current.question);
  speak(`${current.question} ${current.item.w}`);
}

function registrarPrimerIntento(opt) {
  if (answered) return;
  answered = true;
  partida.responder({
    enunciado: `Palabra: ${current.item.w}`,
    dada: opt.w,
    correcta: current.item.w,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseAnswer(e, btn, opt) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(opt);

  if (opt.w === current.item.w) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    $("word").classList.add("happy", "revelada");
    document.querySelectorAll(".opt").forEach((o) => {
      if (o !== btn) o.classList.add("descartada");
    });
    btn.classList.add("glow", "correcta", "happy");

    const praise = pick(praises);
    say(`${praise} ${current.item.w} ${current.item.e} 🎉`);
    speak(`${praise} ${current.item.w}`);
    celebrate();

    setTimeout(() => {
      round++;
      if (round >= TOTAL_ROUNDS) terminar();
      else newRound();
    }, 2800);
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
  deck = nuevaBaraja();
  partida.iniciar(JUEGO);
  newRound();
}

if (HAY_SESION) {
  deck = nuevaBaraja();
  partida.iniciar(JUEGO);
  newRound();
}
