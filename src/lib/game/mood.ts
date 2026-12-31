import type { PixelMatrix } from "./sprites";
import type { PetDTO } from "./types";

export type Mood =
  | "neutral"
  | "happy"
  | "asleep"
  | "sick"
  | "hungry"
  | "sad"
  | "tired";
export type NeedId = "sick" | "hungry" | "dirty" | "tired" | "sad" | "weak";

export const MOOD_LABELS: Record<Mood, string> = {
  happy: "Radiante",
  neutral: "Tranquilo",
  asleep: "Durmiendo",
  sick: "Enfermo",
  hungry: "Hambriento",
  sad: "Triste",
  tired: "Cansado",
};

/** Por debajo de este valor un indicador pide atención. */
export const LOW_STAT = 25;

export interface PetNeed {
  id: NeedId;
  /** Icono del globo de pensamiento (clave de ICON_SPRITES). */
  icon: "medicine" | "meal" | "soap" | "moon" | "ball";
  /** Acción del dock que resuelve la necesidad. */
  action: "heal" | "meal" | "clean" | "lights" | "play";
  text: string;
}

type NeedInput = Pick<
  PetDTO,
  | "stage"
  | "status"
  | "isSick"
  | "isSleeping"
  | "hunger"
  | "happiness"
  | "hygiene"
  | "energy"
  | "health"
  | "poopCount"
>;

/** Necesidades actuales, de la más urgente a la menos urgente. */
export function getNeeds(pet: NeedInput): PetNeed[] {
  if (pet.status !== "alive" || pet.stage === "egg") return [];
  const needs: PetNeed[] = [];
  if (pet.isSick) {
    needs.push({ id: "sick", icon: "medicine", action: "heal", text: "Está enfermo. Pulsa Curar." });
  } else if (pet.health < LOW_STAT) {
    needs.push({ id: "weak", icon: "medicine", action: "heal", text: "Está muy débil. Pulsa Curar." });
  }
  // Dormido no puede comer ni jugar: no pidas algo que está bloqueado.
  if (!pet.isSleeping && pet.hunger < LOW_STAT) {
    needs.push({ id: "hungry", icon: "meal", action: "meal", text: "Tiene hambre. Dale Comida." });
  }
  if (pet.poopCount > 0 || pet.hygiene < LOW_STAT) {
    needs.push({ id: "dirty", icon: "soap", action: "clean", text: "Necesita un baño. Pulsa Limpiar." });
  }
  if (!pet.isSleeping && pet.energy < LOW_STAT) {
    needs.push({ id: "tired", icon: "moon", action: "lights", text: "Está agotado. Déjale una Siesta." });
  }
  if (!pet.isSleeping && pet.happiness < LOW_STAT) {
    needs.push({ id: "sad", icon: "ball", action: "play", text: "Está triste. Pulsa Jugar." });
  }
  return needs;
}

export function getMood(pet: NeedInput): Mood {
  if (pet.stage === "egg") return "neutral";
  if (pet.isSick) return "sick";
  if (pet.isSleeping) return "asleep";
  const needs = getNeeds(pet);
  const first = needs.find(
    (n) => n.id === "hungry" || n.id === "sad" || n.id === "weak" || n.id === "tired"
  );
  if (first) {
    if (first.id === "hungry") return "hungry";
    if (first.id === "tired") return "tired";
    return "sad";
  }
  if (
    pet.happiness >= 95 &&
    pet.hunger >= 85 &&
    pet.energy >= 80 &&
    pet.health >= 95
  ) {
    return "happy";
  }
  return "neutral";
}

function mix(hex: string, target: string, amount: number): string {
  const channel = (h: string, i: number) => Number.parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) =>
      Math.round(channel(hex, i) * (1 - amount) + channel(target, i) * amount)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

/**
 * Dibuja la expresión sobre el sprite base. Todas las criaturas marcan los ojos
 * con "E" y el cuerpo con "B", así que una sola regla sirve para las 16.
 */
export function applyMood(
  matrix: PixelMatrix,
  palette: Record<string, string>,
  mood: Mood
): { matrix: PixelMatrix; palette: Record<string, string> } {
  if (mood === "neutral") return { matrix, palette };

  const eyes: Array<{ x: number; y: number }> = [];
  matrix.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) if (row[x] === "E") eyes.push({ x, y });
  });
  if (eyes.length === 0) return { matrix, palette };

  const grid = matrix.map((row) => row.split(""));
  const eyeY = Math.max(...eyes.map((e) => e.y));
  const base = eyes.filter((e) => e.y === eyeY).map((e) => e.x);
  const left = Math.min(...base);
  const right = Math.max(...base);
  const paint = (x: number, y: number, ch: string) => {
    const current = grid[y]?.[x];
    // Nunca pisa el contorno ni pinta fuera de la silueta.
    if (current && current !== "." && current !== "O") grid[y][x] = ch;
  };
  const colors: Record<string, string> = {
    ...palette,
    "~": "#2f8fe0",
    M: "#8a1f3d",
    F: "#ff6b9d",
    T: "#5c648a",
  };
  const mouthX = Math.floor((left + right) / 2);

  if (mood === "asleep" || mood === "sick" || mood === "tired") {
    for (const eye of eyes) if (eye.y !== eyeY) grid[eye.y][eye.x] = "B";
    paint(left - 1, eyeY, "E");
    paint(right + 1, eyeY, "E");
  }
  if (mood === "asleep") {
    for (const key of Object.keys(palette)) {
      if (key !== "O" && key !== "E") colors[key] = mix(palette[key], "#48548a", 0.15);
    }
  }
  if (mood === "sick") {
    colors.F = "#e05a6d";
    paint(mouthX, eyeY + 2, "M");
    paint(mouthX + 1, eyeY + 2, "M");
    paint(left - 1, eyeY + 1, "F");
    paint(right + 1, eyeY + 1, "F");
    paint(right + 1, eyeY - 1, "~");
    paint(left - 1, eyeY - 1, "~");
    for (const key of Object.keys(palette)) {
      if (key !== "O" && key !== "E") colors[key] = mix(palette[key], "#8fae5d", 0.55);
    }
  }
  if (mood === "happy") {
    paint(left - 1, eyeY + 1, "F");
    paint(right + 1, eyeY + 1, "F");
    colors.M = "#c93860";
    paint(mouthX, eyeY + 2, "M");
    paint(mouthX + 1, eyeY + 2, "M");
  }
  if (mood === "tired") {
    paint(left, eyeY + 1, "T");
    paint(right, eyeY + 1, "T");
  }
  if (mood === "hungry") {
    for (const dy of [2, 3]) {
      paint(mouthX, eyeY + dy, "M");
      paint(mouthX + 1, eyeY + dy, "M");
    }
  }
  if (mood === "sad") {
    for (const dy of [1, 2]) {
      paint(left, eyeY + dy, "~");
      paint(right, eyeY + dy, "~");
    }
    for (const key of Object.keys(palette)) {
      if (key !== "O" && key !== "E") colors[key] = mix(palette[key], "#7a8bb8", 0.18);
    }
  }

  return { matrix: grid.map((row) => row.join("")), palette: colors };
}
