class EdukiBack extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;

    const label = this.getAttribute("label") || "ATRÁS";

    this.innerHTML = `
        <button type="button" class="btn-back">
            <svg class="btn-back-icono" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
            <span class="btn-back-texto"></span>
        </button>`;

    this.querySelector(".btn-back-texto").textContent = label;
    this.querySelector("button").addEventListener("click", (e) =>
      this.goBack(e),
    );
  }

  goBack(e) {
    popStars(e);
    const href = this.getAttribute("href");
    if (href) window.location.href = href;
    else window.history.back();
  }
}
customElements.define("eduki-back", EdukiBack);
