export interface Illustration {
  url: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  language: string;
  captionLanguage: string;
  release?: () => void;
}

const zoomLevels = [.125, .25, .5, .75, 1, 1.5, 2, 3, 4];

export class Illustrations {
  private readonly dialog = document.querySelector<HTMLDialogElement>("#illustration-dialog")!;
  private readonly viewport = this.dialog.querySelector<HTMLElement>("#illustration-viewport")!;
  private readonly image = this.dialog.querySelector<HTMLImageElement>("img")!;
  private readonly caption = this.dialog.querySelector<HTMLElement>("figcaption")!;
  private readonly background = this.dialog.querySelector<HTMLSelectElement>("#illustration-background")!;
  private readonly fitButton = this.dialog.querySelector<HTMLButtonElement>("#illustration-fit")!;
  private readonly actualButton = this.dialog.querySelector<HTMLButtonElement>("#illustration-actual")!;
  private readonly smallerButton = this.dialog.querySelector<HTMLButtonElement>("#illustration-smaller")!;
  private readonly largerButton = this.dialog.querySelector<HTMLButtonElement>("#illustration-larger")!;
  private readonly level = this.dialog.querySelector<HTMLOutputElement>("output")!;
  private current?: { illustration: Illustration; opener: HTMLButtonElement };
  private scale?: number;

  constructor() {
    this.image.addEventListener("load", () => {
      if (this.open) this.render();
    });
    this.dialog.querySelector("#illustration-close")!.addEventListener("click", () => this.close());
    this.dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.close();
    });
    this.fitButton.addEventListener("click", () => this.zoom());
    this.actualButton.addEventListener("click", () => this.zoom(1));
    this.smallerButton.addEventListener("click", () => {
      const scale = this.scale;
      if (scale === undefined) return;
      const fit = this.fitScale();
      this.zoom(zoomLevels.filter((level) => level > fit && level < scale).at(-1));
    });
    this.largerButton.addEventListener("click", () => {
      const scale = this.scale ?? this.fitScale();
      const next = zoomLevels.find((level) => level > scale);
      if (next !== undefined) this.zoom(next);
    });
    new ResizeObserver(() => {
      if (this.open && this.scale === undefined) this.render();
    }).observe(this.viewport);
  }

  get open(): boolean { return this.dialog.open; }

  show(illustration: Illustration, opener: HTMLButtonElement): void {
    this.current = { illustration, opener };
    this.scale = undefined;
    this.background.value = "theme";
    this.image.src = illustration.url;
    this.image.alt = illustration.alt;
    this.image.lang = illustration.language;
    this.caption.textContent = illustration.caption;
    this.caption.lang = illustration.captionLanguage;
    this.caption.hidden = !illustration.caption;
    this.dialog.showModal();
    this.render();
    this.viewport.scrollTo(0, 0);
    this.caption.scrollTop = 0;
  }

  close(restoreFocus = true): void {
    if (!this.current) return;
    const { opener, illustration } = this.current;
    this.current = undefined;
    this.dialog.close();
    this.image.removeAttribute("src");
    illustration.release?.();
    if (restoreFocus && opener.isConnected) opener.focus({ preventScroll: true });
  }

  private dimensions(): { width: number; height: number } {
    const illustration = this.current!.illustration;
    if (this.image.currentSrc !== illustration.url || !this.image.naturalWidth) return illustration;
    return { width: this.image.naturalWidth, height: this.image.naturalHeight };
  }

  private fitScale({ width, height } = this.dimensions()): number {
    return Math.min(1, this.viewport.offsetWidth / width, this.viewport.offsetHeight / height);
  }

  private zoom(scale?: number): void {
    const viewport = this.viewport;
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth;
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight;
    this.scale = scale;
    this.render();
    viewport.scrollTo(x * viewport.scrollWidth - viewport.clientWidth / 2, y * viewport.scrollHeight - viewport.clientHeight / 2);
  }

  private render(): void {
    const dimensions = this.dimensions();
    const { width, height } = dimensions;
    const scale = this.scale ?? this.fitScale(dimensions);
    this.image.style.width = `${Math.floor(width * scale)}px`;
    this.image.style.height = `${Math.floor(height * scale)}px`;
    this.level.value = `${Math.round(scale * 100)}%`;
    this.fitButton.setAttribute("aria-pressed", String(this.scale === undefined));
    this.actualButton.setAttribute("aria-pressed", String(this.scale === 1));
    this.smallerButton.setAttribute("aria-disabled", String(this.scale === undefined));
    this.largerButton.setAttribute("aria-disabled", String(scale >= zoomLevels.at(-1)!));
  }
}
