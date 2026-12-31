import { BEATS } from "./world/death-timing";
import { CHARGE, swapTimes } from "./world/evolution-timing";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type SoundEffect =
  | "beep"
  | "confirm"
  | "cancel"
  | "feed"
  | "clean"
  | "heal"
  | "win"
  | "lose"
  | "hatch"
  | "evolving"
  | "evolve"
  | "heartbeats"
  | "collapse"
  | "soul"
  | "bell"
  | "coin"
  | "shutter"
  | "graduate"
  | "alert";

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "square",
  gainPeak = 0.08
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(
    gainPeak,
    ctx.currentTime + startOffset + 0.01
  );
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    ctx.currentTime + startOffset + duration
  );

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.01);
}

const CUTSCENE = new Set<SoundEffect>(["heartbeats", "collapse", "soul", "bell"]);

export function playSound(effect: SoundEffect, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  // Sin un toque previo el navegador guarda el audio: mejor callar que sonar a destiempo.
  if (CUTSCENE.has(effect) && ctx.state !== "running") return;

  try {
    switch (effect) {
      case "beep":
        playTone(ctx, 880, 0, 0.05, "square", 0.05);
        break;
      case "confirm":
        playTone(ctx, 660, 0, 0.06, "square", 0.06);
        playTone(ctx, 990, 0.06, 0.08, "square", 0.06);
        break;
      case "cancel":
        playTone(ctx, 440, 0, 0.06, "square", 0.05);
        playTone(ctx, 300, 0.06, 0.08, "square", 0.05);
        break;
      case "feed":
        playTone(ctx, 523, 0, 0.07, "square", 0.06);
        playTone(ctx, 659, 0.08, 0.07, "square", 0.06);
        playTone(ctx, 784, 0.16, 0.1, "square", 0.06);
        break;
      case "clean":
        playTone(ctx, 700, 0, 0.06, "triangle", 0.08);
        playTone(ctx, 1050, 0.06, 0.06, "triangle", 0.08);
        playTone(ctx, 1400, 0.12, 0.09, "triangle", 0.07);
        break;
      case "heal":
        playTone(ctx, 587, 0, 0.08, "sine", 0.09);
        playTone(ctx, 880, 0.09, 0.12, "sine", 0.09);
        playTone(ctx, 1174, 0.2, 0.16, "sine", 0.08);
        break;
      case "win":
        playTone(ctx, 523, 0, 0.08, "square", 0.06);
        playTone(ctx, 659, 0.08, 0.08, "square", 0.06);
        playTone(ctx, 784, 0.16, 0.08, "square", 0.06);
        playTone(ctx, 1046, 0.24, 0.2, "square", 0.07);
        break;
      case "lose":
        playTone(ctx, 392, 0, 0.12, "sawtooth", 0.05);
        playTone(ctx, 330, 0.12, 0.12, "sawtooth", 0.05);
        playTone(ctx, 262, 0.24, 0.2, "sawtooth", 0.05);
        break;
      case "evolving":
        // Un pulso por cada cambio de silueta, siempre un poco más agudo.
        playTone(ctx, 196, 0, CHARGE, "sine", 0.07);
        playTone(ctx, 294, CHARGE * 0.4, CHARGE * 0.6, "sine", 0.06);
        swapTimes().forEach((t, i) => {
          playTone(ctx, 262 * 2 ** (i / 9), CHARGE + t, 0.16, "triangle", 0.09);
          playTone(ctx, 393 * 2 ** (i / 9), CHARGE + t + 0.05, 0.1, "sine", 0.05);
        });
        break;
      case "evolve":
        [523, 659, 784, 1046].forEach((f, i) => playTone(ctx, f, i * 0.1, 0.14, "square", 0.06));
        [784, 1046, 1318].forEach((f) => playTone(ctx, f, 0.46, 0.7, "triangle", 0.07));
        break;
      case "hatch":
        playTone(ctx, 440, 0, 0.07, "square", 0.06);
        playTone(ctx, 554, 0.07, 0.07, "square", 0.06);
        playTone(ctx, 659, 0.14, 0.07, "square", 0.06);
        playTone(ctx, 880, 0.21, 0.1, "square", 0.07);
        playTone(ctx, 1108, 0.31, 0.22, "square", 0.07);
        break;
      case "heartbeats":
        BEATS.forEach((b, i) => {
          const force = 0.34 * (1 - i * 0.17);
          playTone(ctx, 62, b, 0.2, "sine", force);
          playTone(ctx, 124, b, 0.12, "triangle", force * 0.35);
          playTone(ctx, 54, b + 0.24, 0.22, "sine", force * 0.7);
          playTone(ctx, 108, b + 0.24, 0.12, "triangle", force * 0.25);
        });
        break;
      case "collapse":
        playTone(ctx, 70, 0, 0.45, "sine", 0.35);
        playTone(ctx, 110, 0, 0.18, "triangle", 0.16);
        [220, 261.6, 329.6].forEach((f) => playTone(ctx, f, 0.35, 1.5, "sine", 0.035));
        break;
      case "soul":
        // Nana lenta que sube con el alma.
        [329.6, 392, 493.9, 587.3, 659.3, 784, 987.8, 1174.7].forEach((f, i) => {
          playTone(ctx, f, i * 0.46, 1.3, "sine", 0.07);
          playTone(ctx, f * 2, i * 0.46 + 0.02, 0.7, "sine", 0.018);
        });
        break;
      case "bell":
        playTone(ctx, 60, 0.5, 0.35, "sine", 0.3);
        [196, 392, 523.3, 784].forEach((f, i) => playTone(ctx, f, 0.62, 2.4 - i * 0.4, "sine", 0.09 / (i + 1)));
        break;
      case "coin":
        playTone(ctx, 988, 0, 0.07, "square", 0.05);
        playTone(ctx, 1319, 0.07, 0.24, "square", 0.05);
        break;
      case "shutter":
        playTone(ctx, 1900, 0, 0.025, "square", 0.05);
        playTone(ctx, 1100, 0.07, 0.035, "square", 0.05);
        break;
      case "graduate":
        [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => playTone(ctx, f, i * 0.19, 0.24, "triangle", 0.09));
        [523, 659, 784, 1046].forEach((f) => playTone(ctx, f, 1.4, 1.4, "triangle", 0.05));
        break;
      case "alert":
        playTone(ctx, 920, 0, 0.08, "square", 0.05);
        playTone(ctx, 920, 0.14, 0.08, "square", 0.05);
        break;
    }
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}
