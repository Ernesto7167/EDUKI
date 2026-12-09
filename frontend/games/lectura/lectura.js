const JUEGO = "lectura";

const LECTURAS = {
  inicial: [
    {
      titulo: "Toby el perro",
      emoji: "🐕",
      texto: [
        "Toby es un perro de color marrón. A Toby le gusta jugar en el jardín. Su juguete favorito es una pelota roja.",
      ],
      preguntas: [
        {
          q: "¿De qué color es Toby?",
          o: ["Marrón", "Negro", "Blanco", "Gris"],
        },
        {
          q: "¿Dónde le gusta jugar a Toby?",
          o: ["En el jardín", "En la escuela", "En el río", "En la playa"],
        },
        {
          q: "¿Cuál es el juguete favorito de Toby?",
          o: [
            "Una pelota roja",
            "Un hueso grande",
            "Una muñeca",
            "Un carro azul",
          ],
        },
      ],
    },
    {
      titulo: "Luna la gatita",
      emoji: "🐱",
      texto: [
        "Luna es una gatita blanca. A Luna le gusta beber leche. Luna duerme en el sofá.",
      ],
      preguntas: [
        {
          q: "¿De qué color es Luna?",
          o: ["Blanca", "Negra", "Naranja", "Gris"],
        },
        {
          q: "¿Qué le gusta beber a Luna?",
          o: ["Leche", "Jugo", "Café", "Sopa"],
        },
        {
          q: "¿Dónde duerme Luna?",
          o: ["En el sofá", "En el jardín", "En la cocina", "En el carro"],
        },
      ],
    },
  ],

  basico: [
    {
      titulo: "El chef Hugo hace pizza",
      emoji: "👨‍🍳",
      texto: [
        "Hugo es un niño muy listo y activo, le encanta jugar con sus coches y trenes, pero también ayuda en casa. Lo que más le gusta es ayudar a papá en la cocina, le encanta pelar patatas y hacer ensalada. Pero lo que mejor hace es la pizza, él prepara y estira la masa y pone el tomate y el queso. Hugo es un gran Chef.",
      ],
      preguntas: [
        {
          q: "¿Dónde le gusta ayudar a Hugo a su papá?",
          o: ["En la cocina", "En el jardín", "En la escuela", "En el garaje"],
        },
        {
          q: "¿Qué es lo que mejor hace Hugo?",
          o: ["La pizza", "La ensalada", "El pan", "La sopa"],
        },
        {
          q: "¿Qué pone Hugo en la pizza?",
          o: ["Tomate y queso", "Jamón y piña", "Solo pan", "Pollo y arroz"],
        },
      ],
    },
    {
      titulo: "Un día en el parque",
      emoji: "🧺",
      texto: [
        "Ana y su familia fueron al parque el domingo. Llevaron sándwiches, jugo y una pelota. Ana jugó con su hermano Luis mientras su mamá leía un libro bajo un árbol. Al final, recogieron toda la basura y se fueron a casa muy contentos.",
      ],
      preguntas: [
        {
          q: "¿Cuándo fue Ana al parque?",
          o: ["El domingo", "El lunes", "El viernes", "El sábado"],
        },
        {
          q: "¿Con quién jugó Ana?",
          o: [
            "Con su hermano Luis",
            "Con su abuela",
            "Con su perro",
            "Con su maestra",
          ],
        },
        {
          q: "¿Qué hicieron al final?",
          o: [
            "Recogieron la basura",
            "Compraron helado",
            "Corrieron una carrera",
            "Hicieron un dibujo",
          ],
        },
      ],
    },
  ],

  intermedio: [
    {
      titulo: "La excursión",
      emoji: "🌳",
      texto: [
        "Ayer, Pedro y sus compañeros de clase fueron a una excursión. Un autobús, los recogió en el colegio y los llevó hasta un bosque que hay a las afueras de la ciudad. Durante la excursión, tenían que recoger hojas de diferentes colores y observar las diferentes plantas y árboles del paisaje, porque luego cuando llegaran a casa, deberían hacer un dibujo sobre todo lo que habían visto. Todos estaban fascinados con la cantidad de colores de la naturaleza y el aire tan limpio que respiraban.",
      ],
      preguntas: [
        {
          q: "¿Cómo llegaron los niños al bosque?",
          o: ["En autobús", "En tren", "En bicicleta", "A pie"],
        },
        {
          q: "¿Qué tenían que recoger durante la excursión?",
          o: [
            "Hojas de diferentes colores",
            "Piedras pequeñas",
            "Flores amarillas",
            "Insectos",
          ],
        },
        {
          q: "¿Qué debían hacer al llegar a casa?",
          o: [
            "Un dibujo de lo que vieron",
            "Una carta",
            "Una canción",
            "Un examen",
          ],
        },
      ],
    },
    {
      titulo: "El huerto de la escuela",
      emoji: "🥕",
      texto: [
        "En mi escuela hay un huerto donde cada grado cuida un pequeño espacio. Los estudiantes de cuarto grado sembraron tomates, lechugas y zanahorias. Todos los días, un grupo diferente riega las plantas y quita las hierbas malas.",
        "Después de dos meses, cosecharon las verduras y las usaron para preparar una ensalada para todo el colegio. La maestra les explicó que cuidar las plantas requiere paciencia y trabajo en equipo.",
      ],
      preguntas: [
        {
          q: "¿Qué sembraron los estudiantes de cuarto grado?",
          o: [
            "Tomates, lechugas y zanahorias",
            "Papas y maíz",
            "Manzanas y peras",
            "Flores y árboles",
          ],
        },
        {
          q: "¿Qué hace cada día un grupo diferente?",
          o: [
            "Riega las plantas y quita las hierbas malas",
            "Canta a las plantas",
            "Recoge la basura",
            "Pinta las paredes",
          ],
        },
        {
          q: "¿Qué les explicó la maestra?",
          o: [
            "Cuidar plantas requiere paciencia y trabajo en equipo",
            "Que las verduras son caras",
            "Que llueve mucho",
            "Que sembrar es muy fácil",
          ],
        },
      ],
    },
  ],

  avanzado: [
    {
      titulo: "Las jirafas",
      emoji: "🦒",
      texto: [
        "Las jirafas habitan en África. Se las considera el animal más alto del mundo terrestre, pudiendo superar los cinco metros de alto. Su largo cuello puede medir hasta dos metros.",
        "Se alimentan de arbustos y hojas de los árboles. Pueden soportar hasta tres semanas sin beber. ¡Superan al camello! Esto se debe a que no sudan y tienen un sistema digestivo que les permite obtener el agua de las hojas que ingieren.",
        "Las jirafas duermen de pie y muy poco tiempo, entre diez minutos y dos horas por día.",
        "Las manchas en su piel son singulares, como nuestras huellas dactilares. Su color puede indicarnos su edad, cuanto más claras, más jóvenes.",
        "No es fácil escuchar a las jirafas, emiten leves silbidos y sonidos imperceptibles al oído del ser humano.",
        "Las jirafas son animales sociables y no suelen temer al hombre.",
      ],
      preguntas: [
        {
          q: "¿Dónde habitan las jirafas?",
          o: ["En África", "En Asia", "En Europa", "En Australia"],
        },
        {
          q: "¿Cuánto puede medir el cuello de una jirafa?",
          o: [
            "Hasta dos metros",
            "Hasta diez metros",
            "Un metro",
            "Medio metro",
          ],
        },
        {
          q: "¿De qué se alimentan las jirafas?",
          o: [
            "De arbustos y hojas de los árboles",
            "De carne y pescado",
            "De frutas y semillas",
            "De hierba y flores",
          ],
        },
        {
          q: "¿Cuánto tiempo pueden estar sin beber?",
          o: ["Hasta tres semanas", "Un día", "Una hora", "Un año"],
        },
        {
          q: "¿Por qué aguantan tanto tiempo sin beber?",
          o: [
            "No sudan y sacan el agua de las hojas",
            "Beben en los ríos de noche",
            "Guardan agua en el cuello",
            "Comen nieve",
          ],
        },
        {
          q: "¿A qué animal superan en resistencia sin beber?",
          o: ["Al camello", "Al elefante", "Al león", "Al caballo"],
        },
      ],
    },
  ],
};

const retries = [
  "¡Casi! Lee otra vez 📖",
  "¡Ups! Inténtalo de nuevo 💪",
  "¡Tú puedes! Prueba con otra respuesta 🤔",
];

const NIVEL = new URLSearchParams(window.location.search).get("nivel");
const lecturas = LECTURAS[NIVEL];
if (HAY_SESION && !lecturas)
  window.location.replace("/frontend/pages/menu.html");

const TOTAL_ROUNDS = lecturas
  ? lecturas.reduce((n, l) => n + l.preguntas.length, 0)
  : 0;

let lecIdx = 0,
  qIdx = 0;
let score = 0,
  current = null;
let locked = false,
  hadMistake = false;
let answered = false,
  roundStart = 0;
const results = [];

const kiko = document.querySelector("eduki-mascot");
const say = (t) => kiko.say(t);
kiko.addEventListener("click", repetir);

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

const lecturaActual = () => lecturas[lecIdx];
const textoCompleto = (l) => `${l.titulo}. ${l.texto.join(" ")}`;

function dibujarTarjeta(partes) {
  const cuerpo = el("div", "le-cuerpo");
  cuerpo.append(...partes);
  cuerpo.tabIndex = 0;

  const img = el("div", "le-imagen", lecturaActual().emoji);
  img.setAttribute("aria-hidden", "true");

  const tarjeta = el("article", "le-tarjeta pop-in");
  tarjeta.append(cuerpo, img);
  $("items").replaceChildren(tarjeta);
}

function limpiarFranja(fase) {
  document.querySelectorAll("#options .le-dyn").forEach((n) => n.remove());
  $("options").dataset.fase = fase;
}

function crearBoton(clase, icono, texto, alHacerClic, destino = $("options")) {
  const b = el("button", `btn-3d btn-le le-dyn ${clase}`);
  b.type = "button";
  const i = el("span", "btn-le-icono", icono);
  i.setAttribute("aria-hidden", "true");
  b.append(i, el("span", "", texto));
  b.addEventListener("click", (ev) => {
    popStars(ev);
    alHacerClic();
  });
  destino.appendChild(b);
  return b;
}

function mostrarLectura(releer = false) {
  const l = lecturaActual();
  limpiarFranja("leer");

  $("level-badge").textContent = `Lectura ${lecIdx + 1} de ${lecturas.length}`;

  dibujarTarjeta([
    el("p", "le-titulo", l.titulo),
    ...l.texto.map((p) => el("p", "le-parrafo", p)),
  ]);

  crearBoton("btn-le--oir", "🔊", "Escuchar el cuento", () =>
    speak(textoCompleto(l)),
  );
  if (releer) {
    crearBoton("btn-le--seguir", "↩️", "Volver a la pregunta", () => {
      detenerVoz();
      mostrarPregunta();
    });
  } else {
    crearBoton("btn-le--seguir", "❓", "¡Ya leí! Ver la pregunta", () => {
      detenerVoz();
      nuevaPregunta();
    });
  }

  renderProgress(results, TOTAL_ROUNDS);
  say("Lee y responde ❓");
  if (!releer) speak("Lee el cuento con atención");
}

function nuevaPregunta() {
  const p = lecturaActual().preguntas[qIdx];
  locked = false;
  hadMistake = false;
  answered = false;
  roundStart = Date.now();
  current = { q: p.q, correcta: p.o[0], opts: shuffle(p.o), wrong: new Set() };
  mostrarPregunta();
}

function mostrarPregunta() {
  const l = lecturaActual();
  limpiarFranja("preguntar");

  const cajaReleer = el("div", "le-releer");
  crearBoton(
    "btn-le--releer",
    "📖",
    "Leer otra vez",
    () => mostrarLectura(true),
    cajaReleer,
  );

  dibujarTarjeta([el("p", "le-pregunta", current.q), cajaReleer]);

  current.opts.forEach((texto, i) => {
    const b = el("button", "opt le-opt game-btn le-dyn");
    b.type = "button";
    b.dataset.pos = String(i);
    b.setAttribute("aria-label", texto);
    b.append(el("span", "le-opt-texto", texto));

    if (current.wrong.has(texto)) {
      b.classList.add("descartada");
      b.disabled = true;
    } else {
      b.classList.add("pop-in");
      b.style.animationDelay = `${0.1 + i * 0.07}s`;
      b.addEventListener("click", (ev) => chooseAnswer(ev, b, texto));
    }
    $("options").appendChild(b);
  });

  renderProgress(results, TOTAL_ROUNDS);
  say("¡Elige la respuesta! 👇");
  speak(current.q);
}

function repetir() {
  if (!current && !HAY_SESION) return;
  if ($("options").dataset.fase === "preguntar" && current) {
    say(current.q);
    speak(current.q);
  } else {
    say("Lee y responde ❓");
    speak("Lee el cuento y responde");
  }
}

function registrarPrimerIntento(v) {
  if (answered) return;
  answered = true;
  partida.responder({
    enunciado: `${lecturaActual().titulo}: ${current.q}`.slice(0, 200),
    dada: v,
    correcta: current.correcta,
    tiempoMs: Date.now() - roundStart,
  });
}

function chooseAnswer(e, btn, v) {
  if (locked) return;
  popStars(e);
  registrarPrimerIntento(v);

  if (v === current.correcta) {
    locked = true;
    if (!hadMistake) score++;
    results.push(!hadMistake);
    renderProgress(results, TOTAL_ROUNDS);

    document.querySelectorAll(".opt").forEach((o) => {
      if (o !== btn) o.classList.add("descartada");
    });
    btn.classList.add("glow", "correcta");
    document.querySelectorAll(".btn-le--releer").forEach((b) => {
      b.disabled = true;
    });

    const praise = pick(praises);
    say(`${praise} 🎉`);
    speak(`${praise} ${current.correcta}`);
    celebrate();

    setTimeout(avanzar, 2800);
  } else {

    hadMistake = true;
    current.wrong.add(v);
    btn.classList.remove("pop-in");
    btn.classList.add("shake", "descartada");
    btn.disabled = true;
    setTimeout(() => btn.classList.remove("shake"), 600);
    const m = pick(retries);
    say(m);
    speak(m.replace(/[^\p{L}\p{N}¡!¿? ]/gu, ""));
  }
}

function avanzar() {
  qIdx++;
  if (qIdx < lecturaActual().preguntas.length) {
    nuevaPregunta();
    return;
  }
  lecIdx++;
  qIdx = 0;
  if (lecIdx >= lecturas.length) terminar();
  else mostrarLectura();
}

async function terminar() {
  const p = await partida.finalizar();
  showEndModal(score, TOTAL_ROUNDS, p?.puntos ?? null);
}

function restartGame() {
  $("end-modal").hidden = true;
  lecIdx = 0;
  qIdx = 0;
  score = 0;
  current = null;
  results.length = 0;
  partida.iniciar(JUEGO, NIVEL);
  mostrarLectura();
}

if (HAY_SESION && lecturas) {
  partida.iniciar(JUEGO, NIVEL);
  mostrarLectura();
}