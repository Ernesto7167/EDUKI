const prefiereMenosMovimiento = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function puntoDeEvento(e) {
  const t = e?.touches?.[0] ?? e?.changedTouches?.[0];
  return {
    x: e?.clientX || t?.clientX || window.innerWidth / 2,
    y: e?.clientY || t?.clientY || window.innerHeight / 2,
  };
}

function popStars(e, count = 5) {
  if (prefiereMenosMovimiento()) return;
  const { x, y } = puntoDeEvento(e);
  for (let i = 0; i < count; i++) {
    const star = document.createElement("span");
    star.className = "star-pop";
    star.setAttribute("aria-hidden", "true");
    star.textContent = "★";
    star.style.left = `${x + (Math.random() - 0.5) * 60}px`;
    star.style.top = `${y + (Math.random() - 0.5) * 60}px`;
    document.body.appendChild(star);
    setTimeout(() => star.remove(), 800);
  }
}

function celebrate(cantidad = 90) {
  if (prefiereMenosMovimiento()) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.className = "confetti-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const w = (canvas.width = window.innerWidth * dpr);
  const h = (canvas.height = window.innerHeight * dpr);
  const ctx = canvas.getContext("2d");

  const colores = [
    "#ef476f",
    "#ffd166",
    "#06d6a0",
    "#118ab2",
    "#f77f00",
    "#a78bfa",
  ];
  const piezas = Array.from({ length: cantidad }, () => {
    const ang = (-90 + (Math.random() - 0.5) * 80) * (Math.PI / 180);
    const vel = (8 + Math.random() * 10) * dpr;
    return {
      x: w / 2,
      y: h * 0.6,
      vx: Math.cos(ang) * vel,
      vy: Math.sin(ang) * vel,
      tam: (6 + Math.random() * 6) * dpr,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.3,
      color: colores[(Math.random() * colores.length) | 0],
    };
  });

  document.body.appendChild(canvas);
  const DURACION = 140;
  let cuadro = 0;

  (function animar() {
    ctx.clearRect(0, 0, w, h);
    for (const p of piezas) {
      p.vx *= 0.99;
      p.vy = p.vy * 0.99 + 0.35 * dpr;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - cuadro / DURACION);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.6);
      ctx.restore();
    }
    if (++cuadro < DURACION) requestAnimationFrame(animar);
    else canvas.remove();
  })();
}
