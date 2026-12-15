import type { Chapter, FromReader, Preferences, Target } from "../model";
import { isNoteReference, Surface } from "./surface";
import { translate, type Language } from "./strings";

interface Options {
  language: Language;
  preferences: () => Preferences;
  bookLanguage: () => string | undefined;
  post: (message: FromReader) => void;
  follow: (target: Target | string) => void;
  key: (event: KeyboardEvent) => void;
}

function preview(chapter: Chapter, fragment: string): Chapter | undefined {
  if (chapter.scanCount) return;
  const template = document.createElement("template");
  template.innerHTML = chapter.markup;
  const target = template.content.getElementById(fragment);
  const note = target?.closest("[data-spine-note]") ?? target?.closest("p, li, aside, blockquote, dd, td") ?? target;
  if (!note || (!note.textContent?.trim() && !note.matches("img, svg") && !note.querySelector("img, svg"))) return;
  note.removeAttribute("hidden");
  note.removeAttribute("aria-hidden");
  const markup = note.outerHTML;
  if (markup.length > 64_000) return;
  return { ...chapter, markup, styles: "", viewport: undefined };
}

export class Footnotes {
  private readonly dialog = document.querySelector<HTMLDialogElement>("#footnote-dialog")!;
  private readonly frame = document.querySelector<HTMLIFrameElement>("#footnote-content")!;
  private readonly status = document.querySelector<HTMLParagraphElement>("#footnote-status")!;
  private readonly closeButton = this.dialog.querySelector<HTMLButtonElement>("#footnote-close")!;
  private request?: { id: number; target: Target; opener: Element; chapter?: Chapter };
  private sequence = 0;
  private surface?: Surface;
  private creatingSurface?: Promise<Surface>;

  constructor(private readonly options: Options) {
    this.closeButton.addEventListener("click", () => this.close());
    this.dialog.querySelector("#footnote-open")!.addEventListener("click", () => {
      if (this.request) this.follow(this.request.target);
    });
    this.dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.close();
    });
  }

  get open(): boolean { return this.dialog.open; }

  show(target: Target, opener: Element, cached?: Chapter): void {
    this.request = { id: ++this.sequence, target, opener };
    this.status.hidden = false;
    this.status.textContent = translate("noteLoading", this.options.language);
    if (this.open) {
      this.closeButton.focus({ preventScroll: true });
      this.surface?.clear();
      this.dialog.scrollTop = 0;
    } else this.dialog.showModal();
    if (cached) void this.receive(this.sequence, cached);
    else this.options.post({ type: "footnote", path: target.path, id: this.sequence });
  }

  async receive(id: number, chapter?: Chapter): Promise<void> {
    const request = this.request;
    if (request?.id !== id) return;
    const content = chapter && request.target.fragment && preview(chapter, request.target.fragment);
    if (!content) {
      this.status.textContent = translate("noteUnavailable", this.options.language);
      return;
    }
    request.chapter = chapter;
    this.creatingSurface ??= Surface.create(this.frame, this.options.language, {
      link: (target, opener) => this.follow(target, opener),
      key: (event) => {
        this.options.key(event);
        if (event.key === "Escape") {
          event.preventDefault();
          this.close();
        }
      },
    });
    const surface = await this.creatingSurface;
    if (this.request !== request) return;
    this.surface = surface;
    this.frame.contentDocument!.documentElement.setAttribute("data-spine-note-preview", "");
    this.status.hidden = true;
    surface.show(content, { ...this.options.preferences(), publisherStyles: false }, this.options.bookLanguage(), {});
  }

  refreshAppearance(): void {
    if (this.open) this.surface?.apply({ ...this.options.preferences(), publisherStyles: false });
  }

  close(restoreFocus = true): void {
    if (!this.request) return;
    const { opener } = this.request;
    this.request = undefined;
    this.dialog.close();
    this.surface?.clear();
    if (restoreFocus && opener.isConnected) (opener as HTMLElement).focus({ preventScroll: true });
  }

  private follow(target: Target | string, opener?: Element): void {
    const request = this.request;
    if (request && opener && typeof target !== "string" && isNoteReference(opener)) {
      const chapter = request.chapter?.path === target.path ? request.chapter : undefined;
      this.show(target, request.opener, chapter);
      return;
    }
    this.close(typeof target === "string");
    this.options.follow(target);
  }
}
