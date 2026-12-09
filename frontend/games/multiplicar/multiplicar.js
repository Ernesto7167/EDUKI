const JUEGO = "multiplicar";
const TOTAL = 12;

const LEVEL_CONFIG = {
  inicial: { tablas: [1, 2, 3] },
  basico: { tablas: [4, 5, 6] },
  intermedio: { tablas: [7, 8, 9] },
  avanzado: { tablas: [10, 11, 12] },
};

const retries = [
  "¡Casi! Prueba con otro resultado 🤔",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Piensa en la tabla 👆",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

let tabla = 0,
  lastTabla = 0;
let done = 0,
  score = 0,
  marca = 0;
let terminado = false;
let seleccionada = null;
let arrastre = null;
let slotSobre = null;
const results = [];
const intentados = new Set();
const falladas = new Set();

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
  done = 0;
  score = 0;
  terminado = false;
  seleccionada = null;
  results.length = 0;
  intentados.clear();
  falladas.clear();
  marca = Date.now();

  const posibles = cfg.tablas.filter((t) => t !== lastTabla);
  tabla = pick(posibles.length ? posibles : cfg.tablas);
  lastTabla = tabla;

  $("question").textContent = `Completa la tabla del ${tabla}`;
  actualizarMeta();
  dibujar();

  say("¡Arrastra cada multiplicación a su resultado! 👆");
  speak(
    `Completa la tabla del ${tabla}. Arrastra cada multiplicación a su resultado`,
  );
}

function actualizarMeta() {
  $("level-badge").textContent = `Completas ${done} de ${TOTAL}`;
  renderProgress(results, TOTAL);
}

function dibujar() {
  const fichas = Array.from({ length: TOTAL }, (_, i) => crearFicha(i + 1));
  $("tiles-izq").replaceChildren(...fichas.slice(0, TOTAL / 2));
  $("tiles-der").replaceChildren(...fichas.slice(TOTAL / 2));

  const valores = shuffle(
    Array.from({ length: TOTAL }, (_, i) => tabla * (i + 1)),
  );
  $("answers").replaceChildren(...valores.map(crearResultado));
}

function crearFicha(m) {
  const b = el("button", "mu-ficha pop-in", `${tabla} × ${m}`);
  b.type = "button";
  b.dataset.m = String(m);
  b.dataset.i = String(m - 1);
  b.style.animationDelay = `${m * 0.03}s`;
  b.setAttribute("aria-label", `${tabla} por ${m}`);

  b.addEventListener("pointerdown", (e) => iniciarArrastre(e, b));
  b.addEventListener("pointermove", moverArrastre);
  b.addEventListener("pointerup", (e) => terminarArrastre(e, false));
  b.addEventListener("pointercancel", (e) => terminarArrastre(e, true));
  return b;
}

function crearResultado(v, i) {
  const b = el("button", "mu-resp pop-in");
  b.type = "button";
  b.dataset.v = String(v);
  if (String(v).length >= 3) b.classList.add("mu-resp--largo");
  b.style.animationDelay = `${0.1 + i * 0.03}s`;
  b.setAttribute("aria-label", String(v));
  b.append(el("span", "mu-resp-num", v));

  b.addEventListener("click", (e) => {
    if (!seleccionada || b.classList.contains("llena")) return;
    popStars(e);
    intentar(seleccionada, b);
  });
  return b;
}

function iniciarArrastre(e, ficha) {
  if (terminado || arrastre || ficha.classList.contains("usada")) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  arrastre = {
    ficha,
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    fantasma: null,
  };
  try {
    ficha.setPointerCapture(e.pointerId);
  } catch {}
}

function crearFantasma(a) {
  const r = a.ficha.getBoundingClientRect();
  const f = a.ficha.cloneNode(true);
  f.classList.remove("pop-in", "elegida");
  f.classList.add("mu-fantasma");
  f.style.width = `${r.width}px`;
  f.style.height = `${r.height}px`;
  f.removeAttribute("aria-label");
  f.setAttribute("aria-hidden", "true");
  document.body.appendChild(f);
  a.ficha.classList.add("arrastrando");
  a.fantasma = f;
}

function moverArrastre(e) {
  const a = arrastre;
  if (!a || e.pointerId !== a.id) return;
  if (!a.fantasma) {
    if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 8) return;
    crearFantasma(a);
    if (seleccionada) deseleccionar();
  }
  a.fantasma.style.left = `${e.clientX}px`;
  a.fantasma.style.top = `${e.clientY}px`;
  marcarSobre(resultadoEn(e.clientX, e.clientY));
}

function terminarArrastre(e, cancelado) {
  const a = arrastre;
  if (!a || e.pointerId !== a.id) return;
  arrastre = null;
  marcarSobre(null);

  if (a.fantasma) {
    a.fantasma.remove();
    a.ficha.classList.remove("arrastrando");
    if (!cancelado) {
      const slot = resultadoEn(e.clientX, e.clientY);
      if (slot) intentar(a.ficha, slot);
    }
  } else if (!cancelado) {
    elegir(a.ficha);
  }
}

function resultadoEn(x, y) {
  return (
    document.elementFromPoint(x, y)?.closest(".mu-resp:not(.llena)") ?? null
  );
}

function marcarSobre(slot) {
  if (slot === slotSobre) return;
  slotSobre?.classList.remove("sobre");
  slotSobre = slot;
  slotSobre?.classList.add("sobre");
}

function deseleccionar() {
  seleccionada?.classList.remove("elegida");
  seleccionada = null;
}

function elegir(ficha) {
  if (ficha === seleccionada) return deseleccionar();
  deseleccionar();
  seleccionada = ficha;
  ficha.classList.add("elegida");
  const m = ficha.dataset.m;
  say(`${tabla} × ${m}: ¡toca su resultado! 👇`);
  speak(`${tabla} por ${m}`);
}

function repeatQuestion() {
  say(`Completa la tabla del ${tabla} 👆`);
  speak(
    `Completa la tabla del ${tabla}. Arrastra cada multiplicación a su resultado`,
  );
}

function registrarPrimerIntento(m, dada, correcta) {
  if (intentados.has(m)) return;
  intentados.add(m);
  partida.responder({
    enunciado: `${tabla} × ${m} = ?`,
    dada,
    correcta,
    tiempoMs: Date.now() - marca,
  });
}

function intentar(ficha, slot) {
  if (
    terminado ||
    ficha.classList.contains("usada") ||
    slot.classList.contains("llena")
  )
    return;

  const m = Number(ficha.dataset.m);
  const v = Number(slot.dataset.v);
  const correcta = tabla * m;
  registrarPrimerIntento(m, v, correcta);

  if (v === correcta) {
    if (ficha === seleccionada) seleccionada = null;
    ficha.classList.remove("elegida", "pop-in");
    ficha.classList.add("usada");
    ficha.disabled = true;
    ficha.textContent = "";
    ficha.setAttribute("aria-label", `${tabla} por ${m}, resuelta`);

    slot.classList.remove("pop-in", "sobre");
    slot.dataset.i = ficha.dataset.i;
    slot.classList.add("llena", "happy");
    slot.disabled = true;
    slot.setAttribute("aria-label", `${v}, resuelto`);

    const bien = !falladas.has(m);
    if (bien) score++;
    results.push(bien);
    done++;
    marca = Date.now();
    actualizarMeta();

    const r = slot.getBoundingClientRect();
    popStars({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });

    const praise = pick(praises);
    say(`${praise} ${tabla} veces ${m} es ${v} 🎉`);
    speak(`${praise} ${tabla} veces ${m} es ${v}`);

    if (done >= TOTAL) {
      terminado = true;
      setTimeout(terminar, 2200);
    }
  } else {
    falladas.add(m);
    deseleccionar();
    for (const x of [ficha, slot]) {
      x.classList.remove("pop-in", "shake");
      void x.offsetWidth;
      x.classList.add("shake");
      setTimeout(() => x.classList.remove("shake"), 600);
    }
    const msg = pick(retries);
    say(msg);
    speak(msg.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
  }
}

async function terminar() {
  const p = await partida.finalizar();
  showEndModal(score, TOTAL, p?.puntos ?? null);
}

function restartGame() {
  $("end-modal").hidden = true;
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}

if (HAY_SESION && cfg) {
  partida.iniciar(JUEGO, NIVEL);
  newRound();
}
