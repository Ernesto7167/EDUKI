document.querySelector("eduki-mascot").phrases = [
  "¡Hola! ¿Listo para la aventura? 🚀",
  "¡Hoy es un gran día para aprender! 🌟",
  "¡Haz clic en un módulo para jugar! 🎮",
  "¡Eres super inteligente! 🧠✨",
  "¡Vamos a divertirnos juntos! 🎉",
];

function startGame(event) {
  popStars(event);
  window.location.href = "/frontend/pages/roles.html";
}
document.getElementById("btn-iniciar").addEventListener("click", startGame);
