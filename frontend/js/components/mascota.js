class EdukiMascot extends HTMLElement {
  constructor() {
    super();
    this._phrases = [];
    this._i = 0;
  }

  set phrases(list) {
    this._phrases = list;
    this._i = 0;
    if (list.length && !this.hasAttribute("message")) this.say(list[0], false);
  }
  get phrases() {
    return this._phrases;
  }

  connectedCallback() {
    if (this._ready) return;
    this._ready = true;

    const side = this.hasAttribute("side");
    const lg = this.getAttribute("size") === "lg" ? " mascota-svg--lg" : "";
    const leftWing = this.hasAttribute("wave")
      ? "M 45 110 Q 25 90 20 70 Q 35 80 48 100"
      : "M 45 110 Q 25 120 20 135 Q 35 130 48 115";

    const bubble = `<div class="mascota-globo" aria-live="polite"></div>`;

    this.innerHTML = `
        <div class="mascota ${side ? "mascota--lado" : "mascota--arriba"}" role="button" tabindex="0" aria-label="Kiko, la mascota">
            ${side ? "" : bubble}

            <svg class="mascota-svg${lg}" viewBox="0 0 200 200" aria-hidden="true">
                <ellipse cx="100" cy="115" rx="55" ry="65" fill="#4EA8DE" />
                <ellipse cx="100" cy="125" rx="38" ry="42" fill="#FFE49E" />
                <path d="M 85 110 Q 100 120 115 110" stroke="#F4A261" stroke-width="3" fill="none" />
                <path d="M 85 125 Q 100 135 115 125" stroke="#F4A261" stroke-width="3" fill="none" />
                <path d="M 85 140 Q 100 150 115 140" stroke="#F4A261" stroke-width="3" fill="none" />
                <polygon points="55,60 70,30 85,55" fill="#4895EF" />
                <polygon points="115,55 130,30 145,60" fill="#4895EF" />
                <circle cx="75" cy="85" r="24" fill="#FFFFFF" stroke="#333" stroke-width="2"/>
                <circle cx="125" cy="85" r="24" fill="#FFFFFF" stroke="#333" stroke-width="2"/>
                <g class="mascot-eye">
                    <circle cx="78" cy="85" r="12" fill="#2B2D42" />
                    <circle cx="81" cy="81" r="4" fill="#FFFFFF" />
                    <circle cx="122" cy="85" r="12" fill="#2B2D42" />
                    <circle cx="125" cy="81" r="4" fill="#FFFFFF" />
                </g>
                <polygon points="92,92 108,92 100,108" fill="#F77F00" />
                <ellipse cx="80" cy="180" rx="12" ry="6" fill="#F77F00" />
                <ellipse cx="120" cy="180" rx="12" ry="6" fill="#F77F00" />
                <path d="${leftWing}" fill="#3A86FF"/>
                <path d="M 155 110 Q 175 120 180 135 Q 165 130 152 115" fill="#3A86FF"/>
            </svg>

            ${side ? bubble : ""}
        </div>`;

    this._bubble = this.querySelector(".mascota-globo");
    this._bubble.textContent =
      this.getAttribute("message") || this._phrases[0] || "";

    const raiz = this.firstElementChild;
    raiz.addEventListener("click", (e) => this.speak(e));
    raiz.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.speak(e);
      }
    });
  }

  say(text, bounce = true) {
    if (!this._bubble) return;
    this._bubble.textContent = text;
    if (bounce) {
      this._bubble.classList.add("rebote");
      setTimeout(() => this._bubble.classList.remove("rebote"), 200);
    }
  }

  speak(e) {
    if (this._phrases.length) {
      this._i = (this._i + 1) % this._phrases.length;
      this.say(this._phrases[this._i]);
    }
    popStars(e);
  }
}
customElements.define("eduki-mascot", EdukiMascot);
