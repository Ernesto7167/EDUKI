const JUEGO = "letra";
const TOTAL_ROUNDS = 10;
const ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");

const xilofono = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <rect x="8"  y="22" width="14" height="56" rx="5" fill="#ef4444"/>
  <rect x="26" y="28" width="14" height="50" rx="5" fill="#f97316"/>
  <rect x="44" y="34" width="14" height="44" rx="5" fill="#facc15"/>
  <rect x="62" y="40" width="14" height="38" rx="5" fill="#22c55e"/>
  <rect x="80" y="46" width="14" height="32" rx="5" fill="#3b82f6"/>
  <rect x="4" y="84" width="92" height="6" rx="3" fill="#78350f"/>
</svg>`;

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
  { w: "Ñame", e: "🍠" },
  { w: "Oso", e: "🐻" },
  { w: "Perro", e: "🐶" },
  { w: "Queso", e: "🧀" },
  { w: "Reloj", e: "⏰" },
  { w: "Sol", e: "☀️" },
  { w: "Tomate", e: "🍅" },
  { w: "Uva", e: "🍇" },
  { w: "Vaca", e: "🐮" },
  { w: "Wifi", e: "🛜" },
  { w: "Xilófono", e: xilofono },
  { w: "Yoyo", e: "🪀" },
  { w: "Zanahoria", e: "🥕" },
];

const retries = [
  "¡Casi! Piensa otra vez 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Prueba con otra letra 👆",
];

let round = 0,
  score = 0,
  current = null;
let locked = false,
  hadMistake = false;
let answered = false,
  roundStart = 0;
let order = [];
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

  const item = order[round];
  const letter = item.w[0].toUpperCase();
  const rest = item.w.slice(1).toLowerCase();
  current = { item, letter, rest, question: "¿Cuál es la primera letra?" };

  $("question").textContent = current.question;
  $("level-badge").textContent = `Juego ${round + 1} de ${TOTAL_ROUNDS}`;

  const pic = el("button", "picture pop-in");
  pic.type = "button";
  pic.id = "picture";
  pic.setAttribute("aria-label", "Escuchar la palabra");
  pic.innerHTML = item.e;
  pic.addEventListener("click", (ev) => {
    popStars(ev);
    speak(item.w);
  });

  const slot = el("span", "slot");
  slot.id = "slot";
  const box = el("div", "word-box pop-in");
  box.append(slot, el("span", "", rest));

  $("items").replaceChildren(pic, box);

  const opts = new Set([letter]);
  while (opts.size < 4) opts.add(pick(ALPHABET));

  document.querySelectorAll(".opt").forEach((o) => o.remove());
  shuffle([...opts]).forEach((v, i) => {
    const b = el("button", "opt game-btn pop-in");
    b.type = "button";
    b.dataset.pos = String(i);
    b.style.animationDelay = `${0.1 + i * 0.07}s`;
    b.setAttribute("aria-label", `Letra ${v}`);
    b.append(el("span", "opt-num", v), el("span", "opt-raya"));
    b.addEventListener("click", (ev) => chooseAnswer(ev, b, v));
    $("options").appendChild(b);
  });

  renderProgress(results, TOTAL_ROUNDS);
  say("Piensa y elige una letra 👇");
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
    enunciado: `Primera letra de "${current.item.w}"`,
    dada: v,
    correcta: current.letter,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseAnswer(e, btn, v) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(v);

  if (v === current.letter) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    const slot = $("slot");
    slot.textContent = current.letter;
    slot.classList.add("revealed");
    $("picture").classList.add("happy");

    document.querySelectorAll(".opt").forEach((o) => {
      if (o !== btn) o.classList.add("descartada");
    });
    btn.classList.add("glow", "correcta");

    const praise = pick(praises);
    say(`${praise} ${current.letter} de ${current.item.w} 🎉`);
    speak(`${praise} ${current.letter} de ${current.item.w}`);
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

function elegirPalabras() {
  order = shuffle(words).slice(0, TOTAL_ROUNDS);
}

function restartGame() {
  $("end-modal").hidden = true;
  round = 0;
  score = 0;
  results.length = 0;
  elegirPalabras();
  partida.iniciar(JUEGO);
  newRound();
}

if (HAY_SESION) {
  elegirPalabras();
  partida.iniciar(JUEGO);
  newRound();
}
