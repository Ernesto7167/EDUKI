class EdukiEnd extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;

    this.innerHTML = `
        <div id="end-modal" class="fin" role="dialog" aria-modal="true" aria-labelledby="end-titulo" hidden>
            <div class="fin-caja pop-in">
                <div class="fin-trofeo" aria-hidden="true">🏆</div>
                <h3 id="end-titulo" class="fin-titulo">¡Lo lograste!</h3>
                <p id="end-text" class="fin-texto"></p>
                <p id="end-puntos" class="fin-puntos" hidden></p>
                <div id="end-stars" class="fin-estrellas" aria-hidden="true"></div>
                <button type="button" id="end-otra" class="btn-3d btn-otra">¡JUGAR OTRA VEZ! 🎉</button>
                <eduki-back label="SALIR"></eduki-back>
            </div>
        </div>`;

    this.querySelector("eduki-back").setAttribute(
      "href",
      this.getAttribute("href") || "/frontend/pages/menu.html",
    );

    this.querySelector("#end-otra").addEventListener("click", (e) => {
      popStars(e);
      window.restartGame?.();
    });
  }
}
customElements.define("eduki-end", EdukiEnd);
