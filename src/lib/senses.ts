/** Oído y tacto de la mascota: convierte micrófono y movimiento en gestos. Todo se calcula en el dispositivo. */

export type Heard = "voz" | "canto" | "palmas" | "grito";
export type Felt = "sacudida" | "acunar";

const FRAME_GAP = 220;
const CLAP_MAX = 170;
const CLAP_PAIR = 900;
const MIN_LEVEL = 0.014;
const LOUD = 0.34;

/** Tono de una ventana de audio en hercios, o 0 si no hay ninguno claro. */
export function pitchOf(samples: Float32Array, rate: number): number {
  const size = Math.min(1024, samples.length >> 1);
  const max = Math.min(size, Math.floor(rate / 85));
  const min = Math.max(2, Math.floor(rate / 1400));
  const score = (lag: number) => {
    let dot = 0;
    let a = 0;
    let b = 0;
    for (let i = 0; i < size; i += 2) {
      const x = samples[i];
      const y = samples[i + lag];
      dot += x * y;
      a += x * x;
      b += y * y;
    }
    return a && b ? dot / Math.sqrt(a * b) : 0;
  };
  const scores: number[] = [];
  let best = 0;
  for (let lag = min; lag <= max; lag += 1) {
    const s = score(lag);
    scores.push(s);
    if (s > best) best = s;
  }
  if (best < 0.82) return 0;
  // El primer máximo casi igual de bueno: evita quedarse con una octava por debajo.
  for (let i = 1; i < scores.length - 1; i += 1)
    if (scores[i] > best * 0.94 && scores[i] >= scores[i - 1] && scores[i] >= scores[i + 1]) return rate / (min + i);
  return 0;
}

/** Trocea lo que oye en sonidos sueltos y dice qué ha sido cada uno. */
export class Ear {
  private floor = 0.006;
  private start = -1;
  private last = 0;
  private frames = 0;
  private voiced = 0;
  private peak = 0;
  private pitch = 0;
  private held = 0;
  private longest = 0;
  private clapAt = -9999;

  reset() {
    this.start = -1;
    this.clapAt = -9999;
  }

  /** Da por terminado lo que estuviera oyendo. */
  flush(): Heard | null {
    return this.start < 0 ? null : this.finish();
  }

  push(samples: Float32Array, rate: number, now: number): Heard | null {
    let sum = 0;
    for (const s of samples) sum += s * s;
    const level = Math.sqrt(sum / samples.length);
    const active = level > Math.max(MIN_LEVEL, this.floor * 3);
    if (!active) {
      this.floor += (level - this.floor) * 0.05;
      return this.start >= 0 && now - this.last > FRAME_GAP ? this.finish() : null;
    }
    if (this.start < 0) {
      this.start = now;
      this.frames = this.voiced = this.peak = this.pitch = this.held = this.longest = 0;
    }
    const step = this.frames ? now - this.last : 0;
    this.last = now;
    this.frames += 1;
    this.peak = Math.max(this.peak, level);
    const f = pitchOf(samples, rate);
    if (f) this.voiced += 1;
    // Una nota sostenida distingue cantar de hablar.
    this.held = f && this.pitch && Math.abs(f / this.pitch - 1) < 0.05 ? this.held + step : 0;
    this.longest = Math.max(this.longest, this.held);
    this.pitch = f;
    // Un ruido que no termina es el de la habitación, no una voz.
    if (now - this.start > 8000) {
      this.floor = level;
      return this.finish();
    }
    return null;
  }

  private finish(): Heard | null {
    const length = this.last - this.start;
    const voiced = this.voiced / this.frames;
    const at = this.start;
    this.start = -1;
    if (length <= CLAP_MAX && voiced < 0.5) {
      const pair = at - this.clapAt < CLAP_PAIR;
      this.clapAt = pair ? -9999 : at;
      return pair ? "palmas" : null;
    }
    if (voiced < 0.25) return null;
    if (this.peak > LOUD) return "grito";
    return length > 1000 && this.longest >= 380 ? "canto" : "voz";
  }
}

/** Ejes de la pantalla a partir de los del móvil, según cómo esté girada. */
export function toScreen(x: number, y: number, angle: number): [number, number] {
  if (angle === 90) return [-y, x];
  if (angle === 270 || angle === -90) return [y, -x];
  return [x, y];
}

const G = 9.81;
const SHAKE = 11;

/** Distingue una sacudida, un vaivén de cuna y hacia qué lado está inclinado el móvil. */
export class Balance {
  /** -1 inclinado a la izquierda, 1 a la derecha. */
  tilt = 0;
  private g: [number, number, number] | null = null;
  private last = 0;
  private jolts: number[] = [];
  private center = 0;
  private side = 0;
  private swings: number[] = [];

  /** Aceleración con gravedad, ya en ejes de pantalla, y la hora en milisegundos. */
  push(x: number, y: number, z: number, now: number): Felt | null {
    this.g ??= [x, y, z];
    const dt = Math.min(0.2, Math.max(0.001, (now - (this.last || now - 16)) / 1000));
    this.last = now;
    const { g } = this;
    const force = Math.hypot(x - g[0], y - g[1], z - g[2]);
    const k = Math.min(1, dt * 5);
    [x, y, z].forEach((v, i) => (g[i] += (v - g[i]) * k));
    // iPhone da la gravedad con el signo contrario que Android; nadie juega con el móvil boca abajo.
    const sign = g[1] + g[2] >= 0 ? 1 : -1;
    this.tilt = Math.max(-1, Math.min(1, (-g[0] * sign) / G));

    if (force > SHAKE && now - (this.jolts.at(-1) ?? -999) > 70) this.jolts.push(now);
    this.jolts = this.jolts.filter((t) => now - t < 900);
    if (this.jolts.length >= 4) {
      this.jolts = [];
      this.swings = [];
      return "sacudida";
    }

    this.center += (this.tilt - this.center) * Math.min(1, dt * 0.6);
    const off = this.tilt - this.center;
    const side = off > 0.09 ? 1 : off < -0.09 ? -1 : 0;
    if (side && side !== this.side) {
      if (this.swings.length && now - this.swings.at(-1)! < 250) this.swings = [];
      this.side = side;
      this.swings.push(now);
    }
    this.swings = this.swings.filter((t) => now - t < 6500);
    if (this.swings.length >= 5) {
      this.swings = this.swings.slice(-2);
      return "acunar";
    }
    return null;
  }
}
