import type { PetState, Requirement } from "./types";

const DAY = 1440;

export const GRADUATION = { minutes: 3 * DAY, bond: 70, care: 65 };
export const NEST = { firstMinutes: DAY, gapMinutes: 2 * DAY, happiness: 70, health: 80, bond: 50, max: 2 };
/** Vínculo que se puede ganar en un día: hacen falta varios para conocerse bien. */
export const BOND_PER_DAY = 25;

function careAverage(pet: PetState) {
  return pet.careScoreTicks <= 0 ? 100 : Math.max(0, Math.min(100, pet.careScoreSum / pet.careScoreTicks));
}

const need = (id: string, label: string, value: number, goal: number): Requirement => ({
  id,
  label,
  value: Math.floor(Math.min(value, goal)),
  goal,
  done: value >= goal,
});

/** Qué falta para graduarse. Vacío si todavía no es adulta. */
export function graduationRequirements(pet: PetState): Requirement[] {
  if (pet.stage !== "adult") return [];
  return [
    need("tiempo", "Horas de adulta contigo", pet.stageActiveMinutes / 60, GRADUATION.minutes / 60),
    need("vinculo", "Vínculo", pet.bond, GRADUATION.bond),
    need("cuidado", "Cuidado medio", careAverage(pet), GRADUATION.care),
    need("salud", "Sin enfermedad", pet.isSick ? 0 : 1, 1),
  ];
}

export function canGraduate(pet: PetState): boolean {
  const list = graduationRequirements(pet);
  return pet.status === "alive" && list.length > 0 && list.every((r) => r.done);
}

/** Qué falta para que ponga un huevo. Vacío si no puede poner más. */
export function nestRequirements(pet: PetState): Requirement[] {
  if (pet.stage !== "adult" || pet.nestEgg || pet.eggsLaid >= NEST.max) return [];
  const since = pet.eggsLaid ? pet.stageActiveMinutes - pet.lastEggMinutes : pet.stageActiveMinutes;
  const wait = pet.eggsLaid ? NEST.gapMinutes : NEST.firstMinutes;
  return [
    need("tiempo", pet.eggsLaid ? "Horas desde el último huevo" : "Horas de adulta", since / 60, wait / 60),
    need("felicidad", "Felicidad", pet.happiness, NEST.happiness),
    need("salud", "Salud", pet.isSick ? 0 : pet.health, NEST.health),
    need("vinculo", "Vínculo", pet.bond, NEST.bond),
  ];
}

export function canLayEgg(pet: PetState): boolean {
  const list = nestRequirements(pet);
  return pet.status === "alive" && list.length > 0 && list.every((r) => r.done);
}

/** Suma cariño sin pasar del tope del día. */
export function addBond(pet: PetState, amount: number, now: Date): PetState {
  const day = now.toISOString().slice(0, 10);
  const today = pet.bondDay === day ? pet.bondToday : 0;
  const gain = Math.max(0, Math.min(amount, BOND_PER_DAY - today, 100 - pet.bond));
  return {
    ...pet,
    bondDay: day,
    bondToday: Math.round((today + gain) * 100) / 100,
    bond: Math.round((pet.bond + gain) * 100) / 100,
  };
}
