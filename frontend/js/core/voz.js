function speak(text) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-ES";
    u.pitch = 1.5;
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch (err) {}
}

function detenerVoz() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
