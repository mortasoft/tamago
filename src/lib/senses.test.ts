import { describe, expect, it } from "vitest";
import { Balance, Ear, pitchOf, toScreen, type Felt, type Heard } from "./senses";

const RATE = 44100;
const FRAME = 45;

/** Hace oír al oído una señal, ventana a ventana, como el micrófono. */
function listen(signal: (t: number) => number, seconds: number, ear = new Ear()): Heard[] {
  const out: Heard[] = [];
  for (let ms = 0; ms < seconds * 1000; ms += FRAME) {
    const window = new Float32Array(2048);
    for (let i = 0; i < window.length; i += 1) window[i] = signal(ms / 1000 + (i - window.length) / RATE);
    const heard = ear.push(window, RATE, ms);
    if (heard) out.push(heard);
  }
  return out;
}
let seed = 1;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const tone = (f: number, t: number) => Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(4 * Math.PI * f * t) * 0.4;
const between = (t: number, a: number, b: number) => t >= a && t < b;

describe("oído", () => {
  it("mide el tono de una voz y no inventa tono en el ruido", () => {
    for (const f of [120, 220, 440, 880]) {
      const w = Float32Array.from({ length: 2048 }, (_, i) => tone(f, i / RATE));
      expect(Math.abs(pitchOf(w, RATE) / f - 1)).toBeLessThan(0.04);
    }
    expect(pitchOf(Float32Array.from({ length: 2048 }, noise), RATE)).toBe(0);
  });

  it("no oye nada en silencio ni con ruido de fondo constante", () => {
    expect(listen(() => 0, 2)).toEqual([]);
    expect(listen(() => noise() * 0.02, 12)).toEqual([]);
  });

  it("distingue hablar, cantar y gritar", () => {
    // Hablar: el tono se mueve sin parar.
    const talk = (t: number) => (between(t, 0.5, 1.1) ? 0.15 * tone(180 + 60 * Math.sin(t * 9), t) : 0);
    expect(listen(talk, 2)).toEqual(["voz"]);
    const song = (t: number) => (between(t, 0.5, 2.3) ? 0.15 * tone(t < 1.4 ? 262 : 330, t) : 0);
    expect(listen(song, 3)).toEqual(["canto"]);
    expect(listen((t) => (between(t, 0.5, 1) ? 0.9 * tone(300, t) : 0), 2)).toEqual(["grito"]);
  });

  it("conserva lo oído si la mascota la interrumpe", () => {
    const ear = new Ear();
    expect(listen((t) => 0.15 * tone(262, t), 1.4, ear)).toEqual([]);
    expect(ear.flush()).toBe("canto");
    expect(ear.flush()).toBeNull();
  });

  it("necesita dos palmadas seguidas", () => {
    const clap = (t: number, at: number) => (between(t, at, at + 0.07) ? noise() * 0.6 * Math.exp(-(t - at) * 45) : 0);
    expect(listen((t) => clap(t, 0.5), 2)).toEqual([]);
    expect(listen((t) => clap(t, 0.5) + clap(t, 1), 2)).toEqual(["palmas"]);
    expect(listen((t) => clap(t, 0.5) + clap(t, 2.5), 4)).toEqual([]);
  });
});

describe("movimiento", () => {
  const move = (at: (t: number) => [number, number, number], seconds: number) => {
    const balance = new Balance();
    const out: Felt[] = [];
    for (let ms = 0; ms < seconds * 1000; ms += 16) {
      const felt = balance.push(...at(ms / 1000), ms);
      if (felt) out.push(felt);
    }
    return { out, tilt: balance.tilt };
  };
  const lean = (deg: number, sign = 1): [number, number, number] => {
    const a = (deg * Math.PI) / 180;
    return [-Math.sin(a) * 9.81 * sign, Math.cos(a) * 9.81 * sign, 0];
  };

  it("sabe hacia dónde se inclina, igual en Android que en iPhone", () => {
    expect(move(() => lean(30), 2).tilt).toBeCloseTo(0.5, 1);
    expect(move(() => lean(30, -1), 2).tilt).toBeCloseTo(0.5, 1);
    expect(move(() => lean(-30), 2).tilt).toBeCloseTo(-0.5, 1);
    expect(move(() => lean(10), 5).out).toEqual([]);
  });

  it("nota una sacudida y un vaivén, y no los confunde", () => {
    const shake = move((t) => [Math.sin(t * 2 * Math.PI * 5) * 25, 9.81, 0], 0.9).out;
    expect(shake[0]).toBe("sacudida");
    const rock = move((t) => lean(Math.sin(t * 2 * Math.PI * 0.6) * 18), 6).out;
    expect(rock.length).toBeGreaterThan(0);
    expect(new Set(rock)).toEqual(new Set(["acunar"]));
  });

  it("gira los ejes con la pantalla", () => {
    expect(toScreen(1, 2, 0)).toEqual([1, 2]);
    expect(toScreen(1, 2, 90)).toEqual([-2, 1]);
    expect(toScreen(1, 2, 270)).toEqual([2, -1]);
  });
});
