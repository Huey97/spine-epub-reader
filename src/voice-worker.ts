// Executed only in the isolated voice process. Text and PCM travel over IPC,
// never on a command line, in a temporary audio file or through a local server.
import { readFileSync } from "node:fs";
import { join } from "node:path";

interface Engine {
  createOfflineTts(config: object): unknown;
  offlineTtsGenerateWithConfig(engine: unknown, request: object): { samples: Float32Array; sampleRate: number };
}

const addon: Engine = require(join(process.cwd(), "runtime", "sherpa-onnx.node"));
const technical = join(__dirname, "..", "media", "narration.txt");
const words = new Set<string>();
for (const file of ["lexicon-us-en.txt", technical]) {
  for (const entry of readFileSync(file, "utf8").split("\n")) words.add(entry.split(" ", 1)[0]!);
}

// Unknown Latin tokens are silently dropped by the bilingual lexicon. Preserve
// familiar words and spell unfamiliar initialisms, including inside identifiers.
function spokenText(text: string): string {
  return text.replace(/_/g, " ").replace(/[a-z]+/gi, word => {
    if (words.has(word.toLowerCase())) return word;
    return word.replace(/([a-z])([A-Z])/g, "$1 $2").split(" ").map(part =>
      words.has(part.toLowerCase()) || part.length > 18 ? part : [...part].join(" ")).join(" ");
  });
}

const engine = addon.createOfflineTts({
  model: {
    kokoro: {
      model: "model.onnx", voices: "voices.bin", tokens: "tokens.txt",
      lexicon: technical + ",lexicon-us-en.txt,lexicon-zh.txt",
    },
    numThreads: 4, provider: "cpu",
  },
  ruleFsts: "date-zh.fst,number-zh.fst,phone-zh.fst",
  maxNumSentences: 1,
  silenceScale: .25,
});

process.on("message", ({ text, speaker, speed }: { text: string; speaker: number; speed: number }) => {
  try {
    const { samples, sampleRate } = addon.offlineTtsGenerateWithConfig(engine, {
      // Electron requires a copy into V8-managed memory.
      text: spokenText(text), enableExternalBuffer: false, generationConfig: { sid: speaker, speed },
    });
    if (sampleRate !== 24000 || !samples.length || samples.length > 24000 * 74) throw new Error();
    // Keep a sentence boundary audible even when the next buffer is ready.
    const rest = /[。！？.!?][”’"']?$/u.test(text) ? .2 : .075;
    const pcm = new Int16Array(samples.length + Math.round(sampleRate * rest / speed));
    for (let i = 0; i < samples.length; ++i) pcm[i] = Math.round(32767 * Math.max(-1, Math.min(1, samples[i]!)));
    process.send?.(new Uint8Array(pcm.buffer));
  } catch {
    process.send?.(null);
  }
});
process.once("disconnect", () => process.exit());
