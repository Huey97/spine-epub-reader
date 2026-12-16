import type { FromReader, ToReader } from "../model";
import type { Label } from "./strings";
import type { Surface } from "./surface";

type Passage = { text: string; element?: HTMLElement };
type Result = Extract<ToReader, { type: "speech" }>;
const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// Limit synthesis latency, but prefer a complete sentence over an arbitrary cut.
// Split long sentences at a phrase boundary, keeping identifiers and decimals together.
function* phrases(raw: string, element?: HTMLElement): Generator<Passage> {
  const prose = raw.replace(/[_\s]+/gu, " ").trim();
  for (const { segment } of new Intl.Segmenter("en", { granularity: "sentence" }).segment(prose)) {
    let rest = segment.trim();
    while (rest) {
      const width = /\p{Script=Han}/u.test(rest.slice(0, 96)) ? 36 : 108;
      let end = Math.min(width, rest.length);
      if (end < rest.length) {
        const prefix = rest.slice(0, end);
        const clause = Math.max(...Array.from("，,、；;：:", mark => prefix.lastIndexOf(mark)));
        if (clause >= width / 3) end = clause + 1;
        else if (prefix.lastIndexOf(" ") >= width / 3) end = prefix.lastIndexOf(" ") + 1;
        if (/[\uD800-\uDBFF]/.test(rest[end - 1]!)) end--;
      }
      const text = rest.slice(0, end).trim();
      if (/[\p{Script=Han}a-z0-9]/iu.test(text)) yield { text, element };
      rest = rest.slice(end).trimStart();
    }
  }
}

function* passages(frame: HTMLIFrameElement, surface: Surface): Generator<Passage> {
  const selection = frame.contentDocument?.getSelection();
  if (selection && !selection.isCollapsed) {
    yield* phrases(selection.toString());
    return;
  }
  for (const { element, text } of surface.spokenBlocks()) yield* phrases(text, element);
}

export class Narration {
  readonly button = byId<HTMLButtonElement>("listen-button");
  private readonly panel = byId("listening");
  private readonly status = byId("listen-status");
  private readonly pause = byId<HTMLButtonElement>("listen-pause");
  private readonly voice = byId<HTMLSelectElement>("listen-voice");
  private readonly speed = byId<HTMLSelectElement>("listen-speed");
  private readonly close = byId<HTMLButtonElement>("listen-stop");
  private audio?: AudioContext;
  private source?: AudioBufferSourceNode;
  private stream?: Generator<Passage>;
  private queue: Passage[] = [];
  private prepared?: AudioBuffer;
  private paused = false;
  private id = 0;
  private chosen = false;

  constructor(private readonly t: (key: Label) => string,
    private readonly send: (message: FromReader) => void,
    private readonly surface: () => Surface, frame: () => HTMLIFrameElement) {
    this.button.addEventListener("mousedown", event => event.preventDefault());
    this.button.onclick = () => {
      if (!this.panel.hidden) return this.stop();
      this.panel.hidden = false;
      this.button.setAttribute("aria-expanded", "true");
      this.stream = passages(frame(), this.surface());
      const first = this.stream.next().value;
      if (!first) return this.fail("noSpeech");
      this.queue.push(first);
      if (!this.chosen) {
        const lang = frame().contentDocument?.documentElement.lang;
        this.voice.value = /\p{Script=Han}/u.test(first.text) || lang?.startsWith("zh") ? "29" : "0";
      }
      this.audio = new AudioContext();
      void this.audio.resume();
      this.pause.hidden = this.voice.hidden = this.speed.hidden = false;
      this.setPaused(false);
      this.request(first);
      this.pause.focus({ preventScroll: true });
    };
    this.pause.onclick = () => {
      if (!this.audio) return;
      if (this.paused) void this.audio.resume();
      else void this.audio.suspend();
      this.setPaused(!this.paused);
      this.play();
    };
    this.voice.onchange = () => { this.chosen = true; this.restart(); };
    this.speed.onchange = () => this.restart();
    this.close.onclick = () => this.stop();
    this.panel.onkeydown = event => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      this.stop();
    };
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    this.panel.toggleAttribute("data-paused", paused);
    this.pause.ariaLabel = this.pause.title = this.t(paused ? "resume" : "pause");
    this.status.textContent = this.t(paused ? "paused" : this.source ? "playing" : "preparingAudio");
  }

  private request(passage: Passage): void {
    this.send({ type: "speak", id: ++this.id, text: passage.text,
      speaker: Number(this.voice.value), speed: Number(this.speed.value) });
  }

  private restart(): void {
    if (!this.queue.length) return;
    this.clearSource();
    this.send({ type: "stopSpeech" });
    this.setPaused(this.paused);
    this.request(this.queue[0]!);
  }

  receive(data: Result): void {
    if (!this.audio || data.id !== this.id || this.prepared) return;
    if (data.error === "cancelled") return this.stop();
    if (data.error === "unavailable") return this.fail("voiceUnavailable");
    if (!data.pcm?.length || data.pcm.length % 2 || data.pcm.length > 3600000) return this.fail("voiceFailed");
    const pcm = new Int16Array(new Uint8Array(data.pcm).buffer);
    this.prepared = this.audio.createBuffer(1, pcm.length, 24000);
    const channel = this.prepared.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i]! / 32768;
    this.play();
  }

  // Keep at most one synthesized passage ahead of the current one.
  private play(): void {
    if (!this.audio || this.paused || this.source || !this.prepared) return;
    const passage = this.queue[0]!;
    const source = this.source = this.audio.createBufferSource();
    source.buffer = this.prepared;
    this.prepared = undefined;
    source.connect(this.audio.destination);
    source.onended = () => {
      if (this.source !== source) return;
      this.clearSource(false);
      this.queue.shift();
      if (!this.queue.length) return this.stop();
      if (this.prepared) this.play();
      else this.setPaused(this.paused);
    };
    source.start();
    this.status.textContent = this.t("playing");
    if (passage.element) {
      passage.element.setAttribute("data-spine-speaking", "");
      this.surface().followSpeech(passage.element);
    }
    const next = this.queue[1] ?? this.stream?.next().value;
    if (next) {
      this.queue[1] = next;
      this.request(next);
    }
  }

  private clearSource(cancel = true): void {
    if (this.source) {
      this.source.onended = null;
      if (cancel) this.source.stop();
      this.source.disconnect();
      this.source = undefined;
    }
    this.queue[0]?.element?.removeAttribute("data-spine-speaking");
    if (cancel) this.prepared = undefined;
  }

  private fail(reason: Label): void {
    this.reset();
    this.pause.hidden = this.voice.hidden = this.speed.hidden = true;
    this.status.textContent = this.t(reason);
    this.close.focus({ preventScroll: true });
  }

  private reset(): void {
    ++this.id;
    this.clearSource();
    this.queue = [];
    this.stream = undefined;
    if (this.audio) {
      void this.audio.close();
      this.audio = undefined;
      this.send({ type: "stopSpeech" });
    }
  }

  stop(): void {
    if (this.panel.hidden) return;
    this.reset();
    if (this.panel.contains(document.activeElement)) this.button.focus({ preventScroll: true });
    this.panel.hidden = true;
    this.button.setAttribute("aria-expanded", "false");
  }
}
