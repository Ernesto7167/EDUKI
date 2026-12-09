const $ = (id) => document.getElementById(id);
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (list) => list[rand(0, list.length - 1)];
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const praises = [
  "¡Muy bien!",
  "¡Excelente!",
  "¡Eres genial!",
  "¡Lo hiciste!",
  "¡Fantástico!",
  "¡Súper!",
];

const CLAVE_SESION = "eduki_estudiante";
const RUTA_ROLES = "/frontend/pages/roles.html";

function leerSesion() {
  try {
    const s = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
    return s?.token ? s : null;
  } catch {
    return null;
  }
}
const sesion = leerSesion();
const HAY_SESION = !!sesion;
if (!HAY_SESION) window.location.replace(RUTA_ROLES);

async function api(ruta, opciones = {}) {
  const res = await fetch(`/api${ruta}`, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${sesion.token}`,
    },
  });
  const datos = await res.json().catch(() => ({}));
  if (res.status === 401) {
    sessionStorage.removeItem(CLAVE_SESION);
    window.location.replace(RUTA_ROLES);
  }
  if (!res.ok) throw new Error(datos.error || "Algo salió mal");
  return datos;
}

const partida = {
  id: null,
  _cola: Promise.resolve(),

  iniciar(juego, nivel = null) {
    this.id = null;
    this._cola = (async () => {
      try {
        const { partida: p } = await api("/partidas", {
          method: "POST",
          body: JSON.stringify({ juego, nivel }),
        });
        this.id = p.id;
      } catch {}
    })();
    return this._cola;
  },

  responder({ enunciado, dada, correcta, tiempoMs }) {
    this._cola = this._cola
      .then(() => {
        if (!this.id) return;
        return api(`/partidas/${this.id}/respuestas`, {
          method: "POST",
          body: JSON.stringify({
            enunciado: String(enunciado),
            respuesta_dada: String(dada),
            respuesta_correcta: String(correcta),
            tiempo_ms: Math.min(Math.max(Math.round(tiempoMs) || 0, 0), 600000),
          }),
        });
      })
      .catch(() => {});
  },

  async finalizar() {
    await this._cola;
    if (!this.id) return null;
    try {
      const { partida: p } = await api(`/partidas/${this.id}/finalizar`, {
        method: "POST",
      });
      return p;
    } catch {
      return null;
    }
  },
};

function renderProgress(results, total) {
  $("progress").replaceChildren(
    ...Array.from({ length: total }, (_, i) => {
      const s = document.createElement("span");
      s.className = "estrella";
      s.textContent = "★";
      s.setAttribute("aria-hidden", "true");
      if (i < results.length)
        s.classList.add(results[i] ? "estrella--ok" : "estrella--fallo");
      else if (i === results.length) s.classList.add("estrella--actual");
      return s;
    }),
  );
}

function showEndModal(score, total, puntos = null) {
  $("end-text").textContent = `Acertaste ${score} de ${total} a la primera.`;
  $("end-puntos").textContent = puntos == null ? "" : `🏅 ${puntos} puntos`;
  $("end-puntos").hidden = puntos == null;
  $("end-stars").textContent = "⭐".repeat(score) + "☆".repeat(total - score);
  $("end-modal").hidden = false;
  celebrate();
  speak(`¡Lo lograste! Acertaste ${score} de ${total}. ¡Eres un campeón!`);
}

window.addEventListener("pagehide", detenerVoz);
