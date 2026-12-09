const JUEGO = "combinacion";

const LEVEL_CONFIG = {
  inicial: {
    total: 10,
    ops: ["+", "-"],
    min: 1,
    max: 10,
    factores: null,
    producto: 0,
    fraccion: 0.4,
    limites: [13, 10],
  },
  basico: {
    total: 10,
    ops: ["+", "-", "×"],
    min: 1,
    max: 20,
    factores: [2, 5],
    producto: 25,
    fraccion: 0.4,
    limites: [13, 10],
  },
  intermedio: {
    total: 10,
    ops: ["+", "-"],
    min: 3,
    max: 100,
    factores: null,
    producto: 0,
    fraccion: 0.4,
    limites: [13, 10],
  },
  avanzado: {
    total: 10,
    ops: ["+", "-", "×"],
    min: 3,
    max: 100,
    factores: [2, 10],
    producto: 100,
    fraccion: 0.4,
    limites: [13, 10],
  },
};

const retries = [
  "Casi. Revisa los números",
  "Ups. Inténtalo de nuevo",
  "Tú puedes. Prueba con otro número",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const cfg = LEVEL_CONFIG[NIVEL];
if (HAY_SESION && !cfg) window.location.replace("/frontend/pages/menu.html");

let tablero = null;
let sel = null;
let terminado = false;
let totalEq = 0,
  resueltas = 0,
  score = 0;
let tAnterior = 0;

const numAleatorio = (a, b) => (a > b ? null : rand(a, b));

function crearEcuacion(cfg, op, idx, v) {
  const { min, max } = cfg;
  let n1, n2, n3;

  if (op === "+") {
    if (idx === 0) {
      n1 = v;
      n2 = numAleatorio(min, max - v);
      if (n2 === null) return null;
      n3 = n1 + n2;
    } else if (idx === 2) {
      n2 = v;
      n1 = numAleatorio(min, max - v);
      if (n1 === null) return null;
      n3 = n1 + n2;
    } else if (idx === 4) {
      n3 = v;
      n1 = numAleatorio(min, v - min);
      if (n1 === null) return null;
      n2 = n3 - n1;
    } else {
      n1 = rand(min, max - min);
      n2 = rand(min, max - n1);
      n3 = n1 + n2;
    }
  } else if (op === "-") {
    if (idx === 0) {
      n1 = v;
      n2 = numAleatorio(min, v - 1);
      if (n2 === null) return null;
      n3 = n1 - n2;
    } else if (idx === 2) {
      n2 = v;
      n1 = numAleatorio(v + 1, max);
      if (n1 === null) return null;
      n3 = n1 - n2;
    } else if (idx === 4) {
      n3 = v;
      n2 = numAleatorio(min, max - v);
      if (n2 === null) return null;
      n1 = n3 + n2;
    } else {
      n1 = rand(min + 1, max);
      n2 = rand(min, n1 - 1);
      n3 = n1 - n2;
    }
  } else {
    const [fa, fb] = cfg.factores;
    const P = cfg.producto;
    if (idx === 0) {
      if (v < fa || v > fb) return null;
      n1 = v;
      n2 = numAleatorio(fa, Math.min(fb, Math.floor(P / v)));
      if (n2 === null) return null;
      n3 = n1 * n2;
    } else if (idx === 2) {
      if (v < fa || v > fb) return null;
      n2 = v;
      n1 = numAleatorio(fa, Math.min(fb, Math.floor(P / v)));
      if (n1 === null) return null;
      n3 = n1 * n2;
    } else if (idx === 4) {
      const pares = [];
      for (let f = fa; f <= fb; f++) {
        if (v % f === 0 && v / f >= fa && v / f <= fb) pares.push([f, v / f]);
      }
      if (!pares.length) return null;
      [n1, n2] = pick(pares);
      n3 = v;
    } else {
      n1 = rand(fa, fb);
      n2 = numAleatorio(fa, Math.min(fb, Math.floor(P / n1)));
      if (n2 === null) return null;
      n3 = n1 * n2;
    }
  }
  return { op, n: [n1, n2, n3] };
}

function nuevaEcuacion(cfg, idx, v) {
  const orden = shuffle(cfg.ops);
  if (orden.includes("×") && Math.random() < 0.35)
    orden.sort((a, b) => (b === "×") - (a === "×"));
  for (const op of orden) {
    const eq = crearEcuacion(cfg, op, idx, v);
    if (eq) return eq;
  }
  return null;
}

const TIPOS = ["num", "op", "num", "eq", "num"];
const clave = (r, c) => `${r},${c}`;

function intentarTablero(cfg, lim) {
  const mapa = new Map();
  const eqs = [];
  const caja = { r0: 0, r1: 0, c0: 0, c1: 0 };

  function cabe(r, c, dir) {
    const r1 = r + (dir === "v" ? 4 : 0);
    const c1 = c + (dir === "h" ? 4 : 0);
    return (
      Math.max(caja.c1, c1) - Math.min(caja.c0, c) + 1 <= lim[0] &&
      Math.max(caja.r1, r1) - Math.min(caja.r0, r) + 1 <= lim[1]
    );
  }

  function puedeColocar(r, c, dir, valores) {
    const [dr, dc] = dir === "h" ? [0, 1] : [1, 0];
    const [pr, pc] = [dc, dr];
    if (
      mapa.has(clave(r - dr, c - dc)) ||
      mapa.has(clave(r + 5 * dr, c + 5 * dc))
    )
      return false;
    for (let i = 0; i < 5; i++) {
      const rr = r + i * dr,
        cc = c + i * dc;
      const ex = mapa.get(clave(rr, cc));
      if (ex) {
        if (TIPOS[i] !== "num" || ex.tipo !== "num") return false;
        if (ex.sol !== valores[i]) return false;
        if (ex.eqs.some((e) => e.dir === dir)) return false;
      } else if (
        mapa.has(clave(rr + pr, cc + pc)) ||
        mapa.has(clave(rr - pr, cc - pc))
      ) {
        return false;
      }
    }
    return cabe(r, c, dir);
  }

  function colocar(spec, r, c, dir) {
    const [dr, dc] = dir === "h" ? [0, 1] : [1, 0];
    const vals = [spec.n[0], spec.op, spec.n[1], "=", spec.n[2]];
    const eq = { dir, op: spec.op, celdas: [] };
    for (let i = 0; i < 5; i++) {
      const rr = r + i * dr,
        cc = c + i * dc;
      let cel = mapa.get(clave(rr, cc));
      if (!cel) {
        cel = { r: rr, c: cc, tipo: TIPOS[i], eqs: [] };
        if (cel.tipo === "num") cel.sol = vals[i];
        else cel.sim = vals[i];
        mapa.set(clave(rr, cc), cel);
      }
      cel.eqs.push(eq);
      eq.celdas.push(cel);
    }
    eq.nums = [eq.celdas[0], eq.celdas[2], eq.celdas[4]];
    eqs.push(eq);
    caja.r0 = Math.min(caja.r0, r);
    caja.c0 = Math.min(caja.c0, c);
    caja.r1 = Math.max(caja.r1, r + (dir === "v" ? 4 : 0));
    caja.c1 = Math.max(caja.c1, c + (dir === "h" ? 4 : 0));
  }

  colocar(nuevaEcuacion(cfg, null, null), 0, 0, "h");

  let intentos = 0;
  while (eqs.length < cfg.total && intentos++ < 5000) {
    const libres = [...mapa.values()].filter(
      (c) => c.tipo === "num" && c.eqs.length === 1,
    );
    if (!libres.length) break;
    const base = pick(libres);
    const dir = base.eqs[0].dir === "h" ? "v" : "h";
    const [dr, dc] = dir === "h" ? [0, 1] : [1, 0];
    const i = pick([0, 2, 4]);
    const spec = nuevaEcuacion(cfg, i, base.sol);
    if (!spec) continue;
    const r = base.r - i * dr,
      c = base.c - i * dc;
    if (
      puedeColocar(r, c, dir, [spec.n[0], spec.op, spec.n[1], "=", spec.n[2]])
    )
      colocar(spec, r, c, dir);
  }

  return {
    celdas: mapa,
    eqs,
    r0: caja.r0,
    c0: caja.c0,
    filas: caja.r1 - caja.r0 + 1,
    cols: caja.c1 - caja.c0 + 1,
  };
}

const usaTodasLasOps = (t, cfg) =>
  cfg.ops.every((o) => t.eqs.some((e) => e.op === o));

function generarTablero(cfg, lim) {
  let mejor = null,
    mejorPuntos = -1;
  for (let i = 0; i < 60; i++) {
    const t = intentarTablero(cfg, lim);
    const completo = usaTodasLasOps(t, cfg);
    if (t.eqs.length === cfg.total && completo) return t;
    const puntos = t.eqs.length + (completo ? 0.5 : 0);
    if (puntos > mejorPuntos) {
      mejor = t;
      mejorPuntos = puntos;
    }
  }
  return mejor;
}

function esResoluble(t) {
  const conocidas = new Set(
    [...t.celdas.values()].filter((c) => c.tipo === "num" && !c.hueco),
  );
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (const e of t.eqs) {
      const desconocidas = e.nums.filter((c) => !conocidas.has(c));
      if (desconocidas.length === 1) {
        conocidas.add(desconocidas[0]);
        cambio = true;
      }
    }
  }
  return [...t.celdas.values()].every(
    (c) => c.tipo !== "num" || !c.hueco || conocidas.has(c),
  );
}

function asignarHuecos(t, cfg) {
  const nums = [...t.celdas.values()].filter((c) => c.tipo === "num");
  nums.forEach((c) => {
    c.hueco = false;
    c.texto = "";
    c.len = String(c.sol).length;
  });

  const objetivo = Math.round(nums.length * cfg.fraccion);
  let huecos = 0;
  for (const c of shuffle(nums)) {
    if (huecos >= objetivo) break;
    c.hueco = true;
    if (esResoluble(t)) huecos++;
    else c.hueco = false;
  }
  for (const e of t.eqs) {
    if (!e.nums.some((c) => c.hueco)) pick(e.nums).hueco = true;
  }
}

const simboloVisible = (s) => (s === "-" ? "−" : s);

function valorDe(c) {
  if (!c.hueco) return c.sol;
  return c.texto.length >= c.len ? Number(c.texto) : null;
}
function evaluar(e) {
  const [a, b, r] = e.nums.map(valorDe);
  if (a === null || b === null || r === null) return null;
  if (e.op === "+") return a + b === r;
  if (e.op === "-") return a - b === r;
  return a * b === r;
}

const textoEq = (e, f) =>
  `${f(e.nums[0])} ${e.op} ${f(e.nums[1])} = ${f(e.nums[2])}`;

function registrar(e, valida) {
  e.registrada = true;
  if (valida) score++;
  const solucion = textoEq(e, (c) => c.sol);
  partida.responder({
    enunciado: textoEq(e, (c) => (c.hueco ? "_" : c.sol)),
    dada: valida ? solucion : textoEq(e, (c) => valorDe(c)),
    correcta: solucion,
    tiempoMs: Date.now() - tAnterior,
  });
  tAnterior = Date.now();
}

function dibujar() {
  const caja = $("board");
  caja.style.gridTemplateColumns = `repeat(${tablero.cols}, var(--celda))`;
  caja.style.gridTemplateRows = `repeat(${tablero.filas}, var(--celda))`;

  const nodos = [];
  for (const c of tablero.celdas.values()) {
    const esHueco = c.tipo === "num" && c.hueco;
    const nodo = document.createElement(esHueco ? "button" : "div");
    nodo.className = `co-celda co-${c.tipo}${esHueco ? " co-hueco" : ""}`;
    nodo.style.gridRow = String(c.r - tablero.r0 + 1);
    nodo.style.gridColumn = String(c.c - tablero.c0 + 1);

    if (esHueco) {
      nodo.type = "button";
      nodo.setAttribute(
        "aria-label",
        `Casilla vacía, fila ${c.r - tablero.r0 + 1}, columna ${c.c - tablero.c0 + 1}`,
      );
      nodo.addEventListener("click", (ev) => {
        popStars(ev, 2);
        seleccionar(c);
      });
    } else if (c.tipo === "num") {
      nodo.textContent = String(c.sol);
      if (String(c.sol).length >= 3) nodo.classList.add("co-largo");
    } else {
      nodo.textContent = simboloVisible(c.sim);
    }
    c.el = nodo;
    nodos.push(nodo);
  }
  caja.replaceChildren(...nodos);
  caja.classList.remove("pop-in");
  void caja.offsetWidth;
  caja.classList.add("pop-in");
}

function ajustarTamano() {
  if (!tablero) return;
  const z = $("zona");
  const est = getComputedStyle(z);
  const w =
    z.clientWidth - parseFloat(est.paddingLeft) - parseFloat(est.paddingRight);
  const h =
    z.clientHeight - parseFloat(est.paddingTop) - parseFloat(est.paddingBottom);
  const celda = Math.floor(Math.min(w / tablero.cols, h / tablero.filas));
  $("board").style.setProperty(
    "--celda",
    `${Math.max(16, Math.min(60, celda))}px`,
  );
}

function pintarProgreso() {
  $("level-badge").textContent = `Resueltas ${resueltas} de ${totalEq}`;
  const ESTRELLAS = 10;
  const llenas = totalEq ? Math.floor((resueltas / totalEq) * ESTRELLAS) : 0;
  $("progress").replaceChildren(
    ...Array.from({ length: ESTRELLAS }, (_, i) => {
      const s = document.createElement("span");
      s.className = "estrella";
      s.textContent = "★";
      s.setAttribute("aria-hidden", "true");
      if (i < llenas) s.classList.add("estrella--ok");
      else if (i === llenas && resueltas < totalEq)
        s.classList.add("estrella--actual");
      return s;
    }),
  );
}

function refrescar() {
  for (const c of tablero.celdas.values()) {
    if (!c.hueco) continue;
    const lleno = c.texto.length >= c.len;
    const mal = lleno && c.eqs.some((e) => e.mal);
    const bien = lleno && !mal && c.eqs.some((e) => e.valida);
    c.el.textContent = c.texto;
    c.el.classList.toggle("co-sel", c === sel);
    c.el.classList.toggle("co-mal", mal);
    c.el.classList.toggle("co-bien", bien);
    c.el.classList.toggle("co-largo", c.texto.length >= 3);
  }
  pintarProgreso();
}

function huecosOrdenados() {
  return [...tablero.celdas.values()]
    .filter((c) => c.hueco)
    .sort((a, b) => a.r - b.r || a.c - b.c);
}

function seleccionar(c) {
  if (terminado) return;
  sel = c;
  refrescar();
  enfocarEntrada();
}

function siguienteVacio(desde) {
  const lista = huecosOrdenados();
  const inicio = lista.indexOf(desde);
  for (let i = 1; i <= lista.length; i++) {
    const c = lista[(inicio + i) % lista.length];
    if (c.texto.length < c.len) return c;
  }
  return null;
}

function sacudir(e) {
  for (const c of e.nums) {
    if (!c.hueco) continue;
    c.el.classList.add("shake");
    setTimeout(() => c.el.classList.remove("shake"), 600);
  }
}
function brincar(e) {
  for (const c of e.celdas) {
    c.el.classList.add("co-brinco");
    setTimeout(() => c.el.classList.remove("co-brinco"), 600);
  }
}

function tras(c) {
  const afectadas = c.eqs;
  const estabaValida = afectadas.map((e) => e.valida);
  let hayError = false,
    hayNueva = false;

  afectadas.forEach((e, i) => {
    e.mal = false;
    const r = evaluar(e);
    e.valida = r === true;
    if (r === null) return;
    if (!e.registrada) registrar(e, r);
    if (r === false) {
      e.mal = true;
      hayError = true;
      sacudir(e);
    } else if (!estabaValida[i]) {
      hayNueva = true;
      brincar(e);
    }
  });

  resueltas = tablero.eqs.filter((e) => e.valida).length;

  if (hayError) {
    speak(pick(retries));
  } else if (hayNueva && resueltas < totalEq) {
    speak(pick(praises));
  }

  if (c.texto.length >= c.len && !c.eqs.some((e) => e.mal)) {
    const sig = siguienteVacio(c);
    if (sig) sel = sig;
  }
  refrescar();

  if (resueltas === totalEq) ganar();
}

function escribir(digito) {
  if (terminado || !sel) return;
  if (sel.texto.length >= sel.len) sel.texto = "";
  sel.texto += String(digito);
  tras(sel);
}

function borrar() {
  if (terminado || !sel) return;
  sel.texto = "";
  tras(sel);
}

function configurarEntrada() {
  const entrada = $("entrada");
  entrada.addEventListener("input", () => {
    const v = entrada.value;
    entrada.value = "x";
    if (v === "") {
      borrar();
      return;
    }
    for (const d of v.replace(/\D/g, "")) escribir(d);
  });
}
function enfocarEntrada() {
  try {
    $("entrada").focus({ preventScroll: true });
  } catch {}
}

function ganar() {
  terminado = true;
  sel = null;
  refrescar();
  celebrate();
  speak("¡Completaste el crucigrama!");
  setTimeout(terminar, 1800);
}

async function terminar() {
  const p = await partida.finalizar();
  showEndModal(score, totalEq, p?.puntos ?? null);
}

function nuevoTablero() {
  terminado = false;
  sel = null;
  score = 0;
  tAnterior = Date.now();

  const z = $("zona");
  const apaisado = z.clientWidth >= z.clientHeight;
  const lim = apaisado ? cfg.limites : [cfg.limites[1], cfg.limites[0]];

  tablero = generarTablero(cfg, lim);
  asignarHuecos(tablero, cfg);
  for (const e of tablero.eqs) {
    e.registrada = false;
    e.valida = false;
    e.mal = false;
  }
  totalEq = tablero.eqs.length;
  resueltas = 0;

  dibujar();
  ajustarTamano();
  sel = huecosOrdenados()[0] ?? null;
  refrescar();
  speak("Completa el crucigrama");
}

function restartGame() {
  $("end-modal").hidden = true;
  partida.iniciar(JUEGO, NIVEL);
  nuevoTablero();
}

function iniciarJuego() {
  configurarEntrada();
  document.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target === $("entrada")) return;
    if (/^\d$/.test(ev.key)) escribir(ev.key);
    else if (ev.key === "Backspace" || ev.key === "Delete") borrar();
  });
  if ("ResizeObserver" in window)
    new ResizeObserver(ajustarTamano).observe($("zona"));
  else window.addEventListener("resize", ajustarTamano);

  partida.iniciar(JUEGO, NIVEL);
  nuevoTablero();
}

if (HAY_SESION && cfg) iniciarJuego();
