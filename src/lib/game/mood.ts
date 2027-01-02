import { DANGER_HEALTH, TOO_SAD } from "./simulation";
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
  action: "heal" | "meal" | "clean" | "lights" | "play" | "snack";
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
    needs.push({ id: "sick", icon: "medicine", action: "heal", text: pet.health < DANGER_HEALTH ? "Está muy grave. Pulsa Curar ya." : "Está enfermo. Pulsa Curar." });
  } else if (pet.health < LOW_STAT) {
    needs.push({ id: "weak", icon: "medicine", action: "heal", text: "Está muy débil. Pulsa Curar." });
  }
  // Dormido no puede comer ni jugar: no pidas algo que está bloqueado.
  const tooSad = !pet.isSleeping && pet.happiness < TOO_SAD;
  // Rechaza la comida: lo primero es animarla.
  if (tooSad) {
    needs.push({ id: "sad", icon: "ball", action: "play", text: "Está tan triste que no quiere comer. Juega o dale un Snack." });
  }
  if (!pet.isSleeping && pet.hunger < LOW_STAT) {
    needs.push({ id: "hungry", icon: "meal", action: tooSad ? "snack" : "meal", text: tooSad ? "Tiene hambre. Dale un Snack." : "Tiene hambre. Dale Comida." });
  }
  if (pet.poopCount > 0 || pet.hygiene < LOW_STAT) {
    needs.push({ id: "dirty", icon: "soap", action: "clean", text: "Necesita un baño. Pulsa Limpiar." });
  }
  if (!pet.isSleeping && pet.energy < LOW_STAT) {
    needs.push({ id: "tired", icon: "moon", action: "lights", text: "Está agotado. Déjale una Siesta." });
  }
  if (!tooSad && !pet.isSleeping && pet.happiness < LOW_STAT) {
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
