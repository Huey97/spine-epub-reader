import { defaults, type Preferences } from "../model";
import type { Label } from "./strings";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class Appearance {
  readonly button = byId<HTMLButtonElement>("appearance-button");
  private readonly panel = byId("appearance");
  private readonly size = byId<HTMLInputElement>("size");
  private readonly spacing = byId<HTMLInputElement>("spacing");
  private readonly spacingAuto = byId("spacing-auto");
  private readonly publisher = byId<HTMLInputElement>("publisher");
  private readonly family = byId<HTMLInputElement>("font-family");
  private readonly layout = byId("layout-options");
  private readonly expand = byId("layout-button");
  private readonly choices = ["theme", "font", "measure", "pagination"] as const;
  private fixed = false;
  private prefs = defaults;

  constructor(private readonly t: (key: Label) => string, update: (value: Preferences, zoomOnly?: boolean) => void) {
    this.button.addEventListener("click", () => {
      if (this.open) return this.close();
      this.button.setAttribute("aria-expanded", "true");
      this.panel.hidden = false;
      this.panel.scrollTop = 0;
      this.size.focus({ preventScroll: true });
    });
    byId("close-appearance").addEventListener("click", () => this.close(true));
    const dismiss = (event: Event) => {
      const target = event.target as Node;
      if (this.open && !this.panel.contains(target) && !this.button.contains(target)) this.close();
    };
    document.addEventListener("pointerdown", dismiss, { passive: true });
    document.addEventListener("focusin", dismiss);
    this.expand.addEventListener("click", () => {
      this.toggleLayout(this.layout.hidden);
      if (!this.layout.hidden && this.layout.offsetHeight > this.panel.clientHeight) {
        this.spacing.focus();
      } else {
        if (!this.layout.hidden) this.layout.scrollIntoView({ block: "nearest" });
        this.expand.scrollIntoView({ block: "nearest" });
      }
    });

    for (const key of this.choices) {
      for (const option of byId(key).querySelectorAll<HTMLButtonElement>("button")) {
        option.addEventListener("click", () => {
          const value = option.dataset[key];
          if (this.prefs[key] !== value) update({ ...this.prefs, [key]: value });
          if (value === "custom") {
            this.family.select();
            this.family.scrollIntoView({ block: "nearest" });
          }
        });
      }
    }
    const resize = (step: number) => {
      this.size.stepUp(step);
      update({ ...this.prefs, size: this.size.valueAsNumber }, true);
      if (this.prefs.size === 75 || this.prefs.size === 200) this.size.focus();
    };
    byId("size-down").addEventListener("click", () => resize(-1));
    byId("size-up").addEventListener("click", () => resize(1));
    this.track(this.size, () => update({ ...this.prefs, size: this.size.valueAsNumber }, true));
    this.spacingAuto.addEventListener("click", () => update({ ...this.prefs, spacingAuto: !this.prefs.spacingAuto }));
    const setSpacing = () => update({ ...this.prefs, spacing: this.spacing.valueAsNumber, spacingAuto: false });
    this.track(this.spacing, setSpacing);
    // Choosing the current thumb position also opts out of automatic spacing.
    this.spacing.addEventListener("click", () => { if (this.prefs.spacingAuto) setSpacing(); });
    this.publisher.addEventListener("input", () => update({ ...this.prefs, publisherStyles: this.publisher.checked }));
    const applyFamily = () => {
      if (this.prefs.font === "custom" && this.family.value !== (this.prefs.customFont ?? "")) {
        update({ ...this.prefs, customFont: this.family.value });
      }
    };
    this.family.addEventListener("change", applyFamily);
    this.family.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) applyFamily();
    });
    byId("reset").addEventListener("click", () => {
      update(this.fixed ? { ...this.prefs, size: defaults.size, theme: defaults.theme } : defaults);
    });
  }

  get open(): boolean { return !this.panel.hidden; }

  // A drag can cross every stop in one gesture. Update the thumb immediately and reflow once on release.
  private track(slider: HTMLInputElement, commit: () => void): void {
    const output = byId<HTMLOutputElement>(slider.id + "-value");
    slider.addEventListener("input", () => {
      output.value = slider === this.size ? slider.value + "%" : slider.valueAsNumber.toFixed(2);
      slider.setAttribute("aria-valuetext", output.value);
      this.fill(slider);
    });
    slider.addEventListener("change", commit);
  }

  private fill(slider: HTMLInputElement): void {
    const fraction = (slider.valueAsNumber - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
    slider.style.setProperty("--fill", fraction * 100 + "%");
  }

  setVertical(vertical: boolean): void {
    byId("measure").hidden = byId("pagination").hidden = vertical || this.fixed;
  }

  close(restoreFocus = false): void {
    this.panel.hidden = true;
    this.button.setAttribute("aria-expanded", "false");
    if (restoreFocus) this.button.focus();
  }

  private toggleLayout(show: boolean): void {
    this.layout.hidden = !show;
    this.expand.setAttribute("aria-expanded", String(show));
  }

  setFixed(fixed: boolean): void {
    this.fixed = fixed;
    byId("size-label").textContent = this.t(fixed ? "zoom" : "size");
    byId("font").hidden = this.expand.hidden = fixed;
    if (fixed) this.toggleLayout(false);
  }

  render(prefs: Preferences): void {
    this.prefs = prefs;
    document.body.dataset.theme = prefs.theme;
    for (const key of this.choices) {
      for (const option of byId(key).querySelectorAll<HTMLButtonElement>("button")) {
        option.setAttribute("aria-pressed", String(prefs[key] === option.dataset[key]));
      }
    }
    this.family.value = prefs.customFont ?? "";
    byId("font-family-label").hidden = prefs.font !== "custom";
    this.size.value = String(prefs.size);
    this.spacing.value = String(prefs.spacing);
    this.publisher.checked = prefs.publisherStyles;
    this.spacingAuto.setAttribute("aria-pressed", String(prefs.spacingAuto));
    byId<HTMLButtonElement>("size-down").disabled = prefs.size <= Number(this.size.min);
    byId<HTMLButtonElement>("size-up").disabled = prefs.size >= Number(this.size.max);
    byId<HTMLOutputElement>("size-value").value = prefs.size + "%";
    byId<HTMLOutputElement>("spacing-value").value = prefs.spacingAuto ? "" : prefs.spacing.toFixed(2);
    this.size.setAttribute("aria-valuetext", prefs.size + "%");
    this.spacing.setAttribute("aria-valuetext", prefs.spacingAuto ? this.t("autoSpacing") : prefs.spacing.toFixed(2));
    this.fill(this.size);
    this.fill(this.spacing);
  }
}
