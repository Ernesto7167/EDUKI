function speak(text) {
  return new Promise((resolve) => {
    try {
      if (!("speechSynthesis" in window)) return resolve();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "es-ES";
      u.pitch = 1.5;
      u.rate = 0.95;
      u.onend = resolve;
      u.onerror = resolve;
      window.speechSynthesis.speak(u);

      // Red de seguridad: algunos navegadores nunca disparan onend
      setTimeout(resolve, Math.max(4000, text.length * 120));
    } catch (err) {
      resolve();
    }
  });
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function detenerVoz() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
