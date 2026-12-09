class EdukiLogo extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;

    const xl = this.getAttribute("size") === "xl" ? " eduki-logo-text--xl" : "";

    this.innerHTML = `
            <div class="eduki-logo">
                <h1 class="eduki-logo-text${xl}">EDUKI</h1>
            </div>`;

    this.firstElementChild.addEventListener("click", (e) => {
      popStars(e);
      celebrate();
    });
  }
}
customElements.define("eduki-logo", EdukiLogo);
