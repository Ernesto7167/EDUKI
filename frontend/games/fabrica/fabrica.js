const JUEGO = "fabrica";
const TOTAL_ROUNDS = 10;
const SPIN_MS = 2600;

const quitarAcentos = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const p = (w, e, sil) => {
  const s = sil ? sil.split("-") : quitarAcentos(w).split("");
  return { w, e, s, k: s.join("") };
};
const fichas = (txt) => txt.split(" ");

const LEVEL_CONFIG = {
  inicial: {
    silabas: 1,
    cols: 3,
    tablero: fichas("s l r e o i t p n a f m d z g"),
    palabras: [
      p("sol", "☀️"),
      p("flor", "🌸"),
      p("miel", "🍯"),
      p("dos", "2️⃣"),
      p("tres", "3️⃣"),
      p("pez", "🐟"),
      p("pan", "🍞"),
      p("sal", "🧂"),
      p("gris", "🩶"),
      p("tren", "🚆"),
    ],
  },
  basico: {
    silabas: 2,
    cols: 5,
    tablero: fichas(
      "la le li lo lu ma me mi mo mu na ne ni no nu pa pe pi po pu ta te ti to tu",
    ),
    palabras: [
      p("mano", "✋", "ma-no"),
      p("papa", "🥔", "pa-pa"),
      p("mono", "🐒", "mo-no"),
      p("lupa", "🔍", "lu-pa"),
      p("mapa", "🗺️", "ma-pa"),
      p("pino", "🌲", "pi-no"),
      p("moto", "🏍️", "mo-to"),
      p("pato", "🦆", "pa-to"),
      p("luna", "🌙", "lu-na"),
      p("puma", "🐆", "pu-ma"),
    ],
  },
  intermedio: {
    silabas: 3,
    cols: 6,
    tablero: fichas(
      "ca ce ci co cu la le li lo lu ma me mi mo na no pa pe pi po pu ra re ri ro ta te ti to tu",
    ),
    palabras: [
      p("pelota", "⚽", "pe-lo-ta"),
      p("papita", "🍟", "pa-pi-ta"),
      p("tomate", "🍅", "to-ma-te"),
      p("cámara", "📷", "ca-ma-ra"),
      p("paloma", "🕊️", "pa-lo-ma"),
      p("paleta", "🍭", "pa-le-ta"),
      p("maleta", "🧳", "ma-le-ta"),
      p("cometa", "🪁", "co-me-ta"),
      p("corona", "👑", "co-ro-na"),
      p("curita", "🩹", "cu-ri-ta"),
    ],
  },
  avanzado: {
    silabas: 4,
    cols: 6,
    tablero: fichas(
      "ca ce ci co cu la le li lo lu ma me mi mo mu na ne pa pe pi po pu ra re ri ro ru sa se so su ta te ti to tu",
    ),
    palabras: [
      p("caramelo", "🍬", "ca-ra-me-lo"),
      p("mariposa", "🦋", "ma-ri-po-sa"),
      p("película", "🎞️", "pe-li-cu-la"),
      p("satélite", "🛰️", "sa-te-li-te"),
      p("patinete", "🛴", "pa-ti-ne-te"),
      p("camiseta", "👕", "ca-mi-se-ta"),
      p("palomita", "🍿", "pa-lo-mi-ta"),
      p("cocinero", "👨‍🍳", "co-ci-ne-ro"),
      p("marinero", "⚓", "ma-ri-ne-ro"),
      p("caminata", "🚶", "ca-mi-na-ta"),
    ],
  },
};

const COLORES_RUEDA = [
  "#c2410c",
  "#15803d",
  "#9333ea",
  "#1e40af",
  "#0f766e",
  "#dc2626",
  "#6d28d9",
  "#2b7fcb",
  "#be123c",
  "#0e7490",
];

const retries = [
  "¡Casi! Prueba otra vez 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Busca otras sílabas 👆",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

let round = 0,
  score = 0,
  current = null;
let locked = true,
  hadMistake = false;
let answered = false,
  roundStart = 0;
let typed = [];
let order = [];
let rot = 0;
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

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function buildWheel() {
  const NS = "http://www.w3.org/2000/svg";
  const svg = $("wheel");
  const n = cfg.palabras.length;
  const paso = 360 / n;
  const C = 100,
    R = 94;
  const pt = (ang, r) => {
    const a = (ang * Math.PI) / 180;
    return [C + r * Math.sin(a), C - r * Math.cos(a)];
  };
  const mk = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };

  svg.replaceChildren();
  svg.appendChild(mk("circle", { cx: C, cy: C, r: 99, fill: "#fff" }));

  cfg.palabras.forEach((pal, i) => {
    const a0 = i * paso,
      a1 = (i + 1) * paso;
    const [x0, y0] = pt(a0, R);
    const [x1, y1] = pt(a1, R);
    svg.appendChild(
      mk("path", {
        d: `M ${C} ${C} L ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1} Z`,
        fill: COLORES_RUEDA[i % COLORES_RUEDA.length],
        stroke: "rgba(255,255,255,.55)",
        "stroke-width": 0.6,
      }),
    );
    const g = mk("g", { transform: `rotate(${a0 + paso / 2} ${C} ${C})` });
    const t = mk("text", {
      x: C,
      y: C - R * 0.68,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      "font-size": 20,
    });
    t.textContent = pal.e;
    g.appendChild(t);
    svg.appendChild(g);
  });

  svg.appendChild(
    mk("circle", {
      cx: C,
      cy: C,
      r: 15,
      fill: "#fff",
      stroke: "#e2e8f0",
      "stroke-width": 2,
    }),
  );
}

function spinTo(idx, done) {
  const paso = 360 / cfg.palabras.length;
  const centro = idx * paso + paso / 2;
  const falta = (((270 - centro - rot) % 360) + 360) % 360;
  rot += 360 * 3 + falta;
  $("wheel").style.transform = `rotate(${rot}deg)`;
  setTimeout(done, SPIN_MS + 150);
}

function buildBoard() {
  const tab = $("fa-tablero");
  tab.style.setProperty("--cols", String(cfg.cols));
  tab.replaceChildren(
    ...cfg.tablero.map((u) => {
      const b = el("button", "ficha", u);
      b.type = "button";
      b.setAttribute("aria-label", u);
      b.addEventListener("click", (ev) => addUnit(ev, u));
      return b;
    }),
  );
}

function drawSlots() {
  const box = $("fa-slots");
  if (cfg.silabas === 1) {
    box.replaceChildren(el("span", "fa-hueco fa-hueco--largo", typed.join("")));
    return;
  }
  box.replaceChildren(
    ...current.s.map((_, i) =>
      el(
        "span",
        `fa-hueco${typed[i] ? " fa-hueco--lleno" : ""}`,
        typed[i] || "",
      ),
    ),
  );
}

function setEmoji(visible) {
  const e = $("fa-emoji");
  e.textContent = current.e;
  e.classList.toggle("fa-emoji--oculto", !visible);
  if (visible) {
    e.classList.remove("pop-in");
    void e.offsetWidth;
    e.classList.add("pop-in");
  }
}

function newRound() {
  locked = true;
  hadMistake = false;
  answered = false;
  typed = [];

  const pal = cfg.palabras[order[round]];
  current = { ...pal, idx: order[round] };

  const n = cfg.silabas;
  current.question = `Fabrica la palabra de ${n} sílaba${n > 1 ? "s" : ""}`;
  $("question").textContent = current.question;
  $("level-badge").textContent = `Fabricadas ${round + 1} de ${TOTAL_ROUNDS}`;

  $("fa-caja").classList.remove("correcta", "glow", "shake");
  drawSlots();
  setEmoji(false);
  renderProgress(results, TOTAL_ROUNDS);
  say("¡Gira la ruleta! 🎡");

  spinTo(current.idx, () => {
    setEmoji(true);
    locked = false;
    roundStart = Date.now();
    say("¡Piensa y fabrica! 🏭");
    speak(`${current.question}. ${current.w}`);
  });
}

function repeatQuestion() {
  if (!current || locked) return;
  say("¡Piensa y fabrica! 🏭");
  speak(`${current.question}. ${current.w}`);
}
$("fa-emoji").addEventListener("click", repeatQuestion);

function addUnit(ev, u) {
  if (locked || typed.length >= current.s.length) return;
  popStars(ev);
  typed.push(u);
  drawSlots();
  speak(u);
  if (typed.length === current.s.length) setTimeout(checkWord, 450);
}

$("fa-borrar").addEventListener("click", () => {
  if (locked || !typed.length) return;
  typed.pop();
  drawSlots();
});

function registrarPrimerIntento(intento) {
  if (answered) return;
  answered = true;
  partida.responder({
    enunciado: `${current.question} ${current.e}`,
    dada: intento,
    correcta: current.k,
    tiempoMs: Date.now() - roundStart,
  });
}

function checkWord() {
  if (locked) return;
  const intento = typed.join("").toLowerCase();
  registrarPrimerIntento(intento);

  if (intento === current.k) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    $("fa-caja").classList.add("correcta", "glow");
    document.querySelectorAll(".ficha").forEach((f) => (f.disabled = true));

    const praise = pick(praises);
    say(`${praise} ${cap(current.w)} ${current.e} 🎉`);
    speak(`${praise} ${current.w}`);
    celebrate();

    setTimeout(() => {
      document.querySelectorAll(".ficha").forEach((f) => (f.disabled = false));
      round++;
      if (round >= TOTAL_ROUNDS) terminar();
      else newRound();
    }, 3000);
  } else {
    hadMistake = true;
    locked = true;
    const caja = $("fa-caja");
    caja.classList.add("shake");
    const m = pick(retries);
    say(m);
    speak(m.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
    setTimeout(() => {
      caja.classList.remove("shake");
      typed = [];
      drawSlots();
      locked = false;
    }, 800);
  }
}

async function terminar() {
  const pt = await partida.finalizar();
  showEndModal(score, TOTAL_ROUNDS, pt?.puntos ?? null);
}

function nuevoOrden() {
  order = shuffle(cfg.palabras.map((_, i) => i)).slice(0, TOTAL_ROUNDS);
}

function restartGame() {
  $("end-modal").hidden = true;
  round = 0;
  score = 0;
  results.length = 0;
  nuevoOrden();
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}

if (HAY_SESION && cfg) {
  buildWheel();
  buildBoard();
  nuevoOrden();
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}
