import { DECOR_SLOTS, ITEMS_BY_ID, SLOT_LABELS, type RoomPlace } from "./items";

/** Sitios de la casa. El orden es el número de hueco que se guarda: solo se puede añadir al final. */
export const HOUSE_SLOTS: Array<{ label: string; place: RoomPlace }> = [
  { label: "Pared", place: "pared" },
  { label: "Suelo", place: "suelo" },
  { label: "Alfombra", place: "alfombra" },
  { label: "Rincón izquierdo", place: "mueble" },
  { label: "Bajo la ventana", place: "mueble" },
  { label: "Rincón derecho", place: "mueble" },
  { label: "Lado izquierdo", place: "mueble" },
  { label: "Lado derecho", place: "mueble" },
  { label: "Cuadro izquierdo", place: "cuadro" },
  { label: "Cuadro derecho", place: "cuadro" },
];

export const slotsOf = (island: string): string[] => (island === "casa" ? HOUSE_SLOTS.map((s) => s.label) : SLOT_LABELS);

/** Dice si un objeto cabe en un hueco: los muebles de exterior van en las islas y los de interior, en casa. */
export function fits(island: string, slot: number, itemId: string): boolean {
  const item = ITEMS_BY_ID[itemId];
  if (!item) return false;
  if (island === "casa") return item.kind === "room" && item.place === HOUSE_SLOTS[slot]?.place;
  return item.kind === "decor" && slot >= 0 && slot < DECOR_SLOTS;
}
