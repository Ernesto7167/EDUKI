const RUTA_JUEGOS = "/frontend/pages/menu.html";
const RUTA_PANEL = "panel.html";

const CLAVE_SESION = "eduki_estudiante";
const CLAVE_SESION_DOCENTE = "eduki_docente";

const $ = (id) => document.getElementById(id);

document.querySelector("eduki-mascot").phrases = [
  "¿Eres estudiante o maestro? ¡Haz clic! 👇",
  "¡Los exploradores van a la izquierda! 🎒",
  "¡Los maestros ingresan por la derecha! 📚",
  "¡Elige tu perfil para comenzar! ✨",
  "¡EDUKI es súper divertido! 🎉",
];

const TIEMPO_AVISO = 5000;
const temporizadoresAviso = {};

function mostrarAviso(idCaja, idTexto, mensaje) {
  $(idTexto).textContent = mensaje;
  $(idCaja).hidden = false;
  clearTimeout(temporizadoresAviso[idCaja]);
  temporizadoresAviso[idCaja] = setTimeout(() => {
    $(idCaja).hidden = true;
  }, TIEMPO_AVISO);
}

function ocultarAviso(idCaja) {
  clearTimeout(temporizadoresAviso[idCaja]);
  $(idCaja).hidden = true;
}

function marcarCampo(campo) {
  if (!campo) return;
  campo.classList.remove("campo-error");
  void campo.offsetWidth;
  campo.classList.add("campo-error");
  campo.focus?.();
}

function limpiarCampos(form) {
  form
    .querySelectorAll(".campo-error")
    .forEach((c) => c.classList.remove("campo-error"));
}

let modalAbierto = null;
let quienAbrio = null;

function abrirModal(modal, enfocar) {
  quienAbrio = document.activeElement;
  modalAbierto = modal;
  modal.hidden = false;
  (enfocar || modal.querySelector("button, input"))?.focus();
}

function cerrarModal() {
  if (!modalAbierto) return;
  modalAbierto.hidden = true;
  modalAbierto = null;
  if (typeof detenerVoz === "function") detenerVoz();
  quienAbrio?.focus?.();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarModal();
});

document.querySelectorAll(".modal").forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) cerrarModal();
  });
});

async function api(ruta, opciones = {}) {
  let res;
  try {
    res = await fetch(`/api${ruta}`, {
      headers: { "Content-Type": "application/json" },
      ...opciones,
    });
  } catch {
    throw new Error("No hay conexión con el servidor. ¡Intenta otra vez!");
  }
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      datos.detalles?.[0]?.mensaje ||
        datos.error ||
        "Algo salió mal. ¡Intenta otra vez!",
    );
  }
  return datos;
}

function guardarSesion({ token, estudiante }) {
  try {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ token, estudiante }));
  } catch {}
}

const formEst = $("student-form");
let modoEst = "login";
let avataresCargados = false;
let hayAvatares = null;
let enviandoEst = false;

const textoBoton = () =>
  modoEst === "registro" ? "¡CREAR MI CUENTA!" : "¡ENTRAR A JUGAR!";

function mostrarErrorEst(mensaje, campo) {
  mostrarAviso("student-error", "student-error-texto", mensaje);
  marcarCampo(campo);
  if (typeof speak === "function") speak(mensaje);
}
function limpiarErrorEst() {
  ocultarAviso("student-error");
  limpiarCampos(formEst);
}

function setEnviandoEst(valor) {
  enviandoEst = valor;
  $("student-enviar").disabled = valor;
  $("student-enviar-texto").textContent = valor ? "UN MOMENTO…" : textoBoton();
}

function cambiarModoEst(nuevo) {
  modoEst = nuevo;
  const registro = nuevo === "registro";

  for (const [id, activa] of [
    ["tab-login", !registro],
    ["tab-registro", registro],
  ]) {
    $(id).classList.toggle("est-tab--activa", activa);
    $(id).setAttribute("aria-selected", String(activa));
  }
  $("student-avatares").hidden = !registro || hayAvatares === false;
  $("student-enviar-texto").textContent = textoBoton();
  limpiarErrorEst();

  if (registro) cargarAvatares();
}

function crearAvatar(av) {
  const etiqueta = document.createElement("label");
  etiqueta.className = "est-avatar";
  etiqueta.title = av.nombre;

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "avatar";
  radio.value = String(av.id);
  radio.setAttribute("aria-label", av.nombre);

  const cara = document.createElement("span");
  cara.className = "est-avatar-cara";
  cara.setAttribute("aria-hidden", "true");
  if (/^(https?:\/\/|\/|data:image\/)/i.test(av.url)) {
    const img = document.createElement("img");
    img.src = av.url;
    img.alt = "";
    cara.appendChild(img);
  } else {
    cara.textContent = av.url;
  }

  etiqueta.append(radio, cara);
  return etiqueta;
}

async function cargarAvatares() {
  if (avataresCargados) return;
  const lista = $("student-avatares-lista");
  lista.replaceChildren(
    ...Array.from({ length: 5 }, () => {
      const s = document.createElement("span");
      s.className = "est-avatar-cara est-avatar-esqueleto";
      return s;
    }),
  );
  try {
    const { avatares } = await api("/avatares");
    avataresCargados = true;
    hayAvatares = avatares.length > 0;
    lista.replaceChildren(...avatares.map(crearAvatar));
    $("student-avatares").hidden = !hayAvatares || modoEst !== "registro";
  } catch {
    const aviso = document.createElement("p");
    aviso.className = "est-avatares-estado";
    aviso.textContent =
      "No pudimos cargar los personajes. ¡Podrás elegir uno después!";
    lista.replaceChildren(aviso);
  }
}

$("btn-estudiante").addEventListener("click", (e) => {
  popStars(e);
  celebrate();
  formEst.reset();
  $("student-pin").type = "password";
  $("student-ver-pin").setAttribute("aria-pressed", "false");
  setEnviandoEst(false);
  cambiarModoEst("login");
  abrirModal($("student-modal"), $("student-codigo"));
});

$("student-cerrar").addEventListener("click", cerrarModal);

$("tab-login").addEventListener("click", () => cambiarModoEst("login"));
$("tab-registro").addEventListener("click", () => cambiarModoEst("registro"));

$("student-pin").addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/\D/g, "").slice(0, 3);
});
$("student-ver-pin").addEventListener("click", (e) => {
  const pin = $("student-pin");
  const mostrar = pin.type === "password";
  pin.type = mostrar ? "text" : "password";
  e.currentTarget.setAttribute("aria-pressed", String(mostrar));
  e.currentTarget.setAttribute(
    "aria-label",
    mostrar ? "Ocultar clave" : "Mostrar clave",
  );
  pin.focus();
});

formEst.addEventListener("input", (e) => {
  e.target.classList.remove("campo-error");
  if (e.target.name === "avatar")
    $("student-avatares-lista").classList.remove("campo-error");
});

$("student-avatares-lista").addEventListener("click", (e) => {
  if (e.target.tagName === "INPUT") popStars(e);
});

formEst.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (enviandoEst) return;
  limpiarErrorEst();

  const codigo = $("student-codigo").value.trim().toUpperCase();
  const nombre = $("student-nombre").value.trim().replace(/\s+/g, " ");
  const pin = $("student-pin").value;
  const avatar = formEst.querySelector('input[name="avatar"]:checked');

  if (codigo.length < 4)
    return mostrarErrorEst(
      "Escribe el código de tu salón (te lo da tu maestro).",
      $("student-codigo"),
    );
  if (nombre.length < 2)
    return mostrarErrorEst("Escribe tu nombre.", $("student-nombre"));
  if (!/^\d{3}$/.test(pin))
    return mostrarErrorEst("Falta tu clave secreta.", $("student-pin"));
  if (modoEst === "registro" && hayAvatares && !avatar)
    return mostrarErrorEst("¡Elige tu personaje!", $("student-avatares-lista"));

  const cuerpo = { codigo_grupo: codigo, nombre, pin };
  if (modoEst === "registro" && avatar) cuerpo.avatar_id = Number(avatar.value);

  setEnviandoEst(true);
  try {
    const datos = await api(
      modoEst === "registro" ? "/estudiantes/registro" : "/estudiantes/login",
      { method: "POST", body: JSON.stringify(cuerpo) },
    );
    guardarSesion(datos);
    celebrate();
    setTimeout(() => {
      window.location.href = RUTA_JUEGOS;
    }, 900);
  } catch (err) {
    mostrarErrorEst(err.message);
    setEnviandoEst(false);
  }
});

const formDoc = $("teacher-form");
let modoDoc = "login";
let enviandoDoc = false;

const textoBotonDoc = () =>
  modoDoc === "registro" ? "CREAR MI CUENTA" : "INGRESAR AL PANEL";

function mostrarErrorDoc(mensaje, campo) {
  mostrarAviso("teacher-error", "teacher-error-texto", mensaje);
  marcarCampo(campo);
}
function limpiarErrorDoc() {
  ocultarAviso("teacher-error");
  limpiarCampos(formDoc);
}

function setEnviandoDoc(valor) {
  enviandoDoc = valor;
  $("teacher-enviar").disabled = valor;
  $("teacher-enviar-texto").textContent = valor
    ? "UN MOMENTO…"
    : textoBotonDoc();
}

function cambiarModoDoc(nuevo) {
  modoDoc = nuevo;
  const registro = nuevo === "registro";

  for (const [id, activa] of [
    ["tab-docente-login", !registro],
    ["tab-docente-registro", registro],
  ]) {
    $(id).classList.toggle("mae-tab--activa", activa);
    $(id).setAttribute("aria-selected", String(activa));
  }
  $("teacher-nombre-grupo").hidden = !registro;
  $("teacher-password").autocomplete = registro
    ? "new-password"
    : "current-password";
  $("teacher-password").placeholder = registro
    ? " Mínimo 6 caracteres "
    : "* * * * * *";
  $("teacher-enviar-texto").textContent = textoBotonDoc();
  limpiarErrorDoc();
}

function guardarSesionDocente(datos) {
  try {
    sessionStorage.setItem(
      CLAVE_SESION_DOCENTE,
      JSON.stringify({
        access_token: datos.access_token,
        refresh_token: datos.refresh_token,
        expires_at: datos.expires_at,
        docente: datos.docente,
      }),
    );
  } catch {}
}

$("btn-maestro").addEventListener("click", (e) => {
  popStars(e);
  formDoc.reset();
  $("teacher-password").type = "password";
  $("teacher-ver-pass").setAttribute("aria-pressed", "false");
  $("teacher-ver-pass").setAttribute("aria-label", "Mostrar contraseña");
  setEnviandoDoc(false);
  cambiarModoDoc("login");
  abrirModal($("teacher-modal"), $("teacher-email"));
});

$("teacher-cerrar").addEventListener("click", cerrarModal);

$("tab-docente-login").addEventListener("click", () => cambiarModoDoc("login"));
$("tab-docente-registro").addEventListener("click", () =>
  cambiarModoDoc("registro"),
);

$("teacher-ver-pass").addEventListener("click", (e) => {
  const campo = $("teacher-password");
  const mostrar = campo.type === "password";
  campo.type = mostrar ? "text" : "password";
  e.currentTarget.setAttribute("aria-pressed", String(mostrar));
  e.currentTarget.setAttribute(
    "aria-label",
    mostrar ? "Ocultar contraseña" : "Mostrar contraseña",
  );
  campo.focus();
});

formDoc.addEventListener("input", (e) =>
  e.target.classList.remove("campo-error"),
);

formDoc.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (enviandoDoc) return;
  limpiarErrorDoc();

  const registro = modoDoc === "registro";
  const nombre = $("teacher-nombre").value.trim().replace(/\s+/g, " ");
  const email = $("teacher-email").value.trim().toLowerCase();
  const password = $("teacher-password").value;

  if (registro && nombre.length < 2)
    return mostrarErrorDoc(
      "Escribe tu nombre (mínimo 2 letras).",
      $("teacher-nombre"),
    );
  if (!/^\S+@\S+\.\S+$/.test(email))
    return mostrarErrorDoc("Escribe un correo válido.", $("teacher-email"));
  if (!password)
    return mostrarErrorDoc("Escribe tu contraseña.", $("teacher-password"));
  if (registro && password.length < 6)
    return mostrarErrorDoc(
      "La contraseña debe tener al menos 6 caracteres.",
      $("teacher-password"),
    );

  setEnviandoDoc(true);
  try {
    if (registro) {
      await api("/docentes/registro", {
        method: "POST",
        body: JSON.stringify({ nombre, email, password }),
      });
    }

    let sesion;
    try {
      sesion = await api("/docentes/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    } catch (err) {
      if (!registro) throw err;
      cambiarModoDoc("login");
      setEnviandoDoc(false);
      return mostrarErrorDoc(
        "¡Cuenta creada! Ahora inicia sesión con tu correo y contraseña.",
        $("teacher-password"),
      );
    }

    guardarSesionDocente(sesion);
    celebrate();
    setTimeout(() => {
      window.location.href = RUTA_PANEL;
    }, 900);
  } catch (err) {
    mostrarErrorDoc(err.message);
    setEnviandoDoc(false);
  }
});
