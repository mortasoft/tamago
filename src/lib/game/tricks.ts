import type { TraitId } from "./personality";

/** Trucos que se enseñan con práctica. Cada carácter tiene uno que le sale solo y otro que le cuesta. */

export type TrickId = "saludar" | "girar" | "cantar";
export type Talent = "easy" | "normal" | "hard";

export const TRICKS: Array<{ id: TrickId; name: string; text: string }> = [
  { id: "saludar", name: "Saludar", text: "Levanta la mano y hace una reverencia." },
  { id: "girar", name: "Girar", text: "Una pirueta sin marearse." },
  { id: "cantar", name: "Cantar", text: "Una canción con su propia voz." },
];

/** Puntos de práctica que hacen falta para dominar un truco. */
export const TRICK_GOAL = 12;
export const TRICK_ENERGY = 6;
/** Con este vínculo atiende mejor y aprende antes. */
export const TRICK_BOND = 50;

const TALENTS: Record<TraitId, { easy: TrickId; hard: TrickId }> = {
  glotona: { easy: "cantar", hard: "girar" },
  dormilona: { easy: "cantar", hard: "saludar" },
  juguetona: { easy: "girar", hard: "cantar" },
  timida: { easy: "girar", hard: "saludar" },
  curiosa: { easy: "saludar", hard: "cantar" },
  tranquila: { easy: "saludar", hard: "girar" },
};

export const isTrick = (value: unknown): value is TrickId => TRICKS.some((t) => t.id === value);

export function talentFor(trait: TraitId, trick: TrickId): Talent {
  const { easy, hard } = TALENTS[trait];
  return trick === easy ? "easy" : trick === hard ? "hard" : "normal";
}

/** Lo que avanza en una práctica. */
export function practiceGain(trait: TraitId, trick: TrickId, bond: number): number {
  return { easy: 4, normal: 2, hard: 1 }[talentFor(trait, trick)] + (bond >= TRICK_BOND ? 1 : 0);
}

export type TrickBook = Partial<Record<TrickId, number>>;

export const knows = (book: TrickBook | undefined, trick: TrickId) => (book?.[trick] ?? 0) >= TRICK_GOAL;
export const knownTricks = (book: TrickBook | undefined) => TRICKS.filter((t) => knows(book, t.id)).map((t) => t.id);

// El avance vive en los contadores del jugador: así lo conserva también tras graduarse.
export const trickKey = (petId: string, trick: TrickId) => `t:${petId}:${trick}`;
export const friendKey = (petId: string) => `f:${petId}`;

/** Separa los contadores de trucos y amistades de los demás. */
export function readBooks(counters: Record<string, number>) {
  const tricks: Record<string, TrickBook> = {};
  const friends: Record<string, number> = {};
  for (const [key, value] of Object.entries(counters)) {
    const [kind, petId, trick] = key.split(":");
    if (kind === "t" && isTrick(trick)) (tricks[petId] ??= {})[trick] = Math.min(TRICK_GOAL, value);
    else if (kind === "f" && petId) friends[petId] = value;
  }
  return { tricks, friends };
}
