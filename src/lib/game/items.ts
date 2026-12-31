import type { EventId } from "./calendar";

export type ItemKind = "food" | "hat" | "decor" | "tool" | "egg";

export interface ItemDef {
  id: string;
  kind: ItemKind;
  name: string;
  text: string;
  price: number;
  /** Solo se vende durante este evento. */
  event?: EventId;
  effect?: { hunger?: number; happiness?: number; energy?: number; hygiene?: number; health?: number };
}

const food = (id: string, name: string, price: number, text: string, effect: ItemDef["effect"]): ItemDef => ({ id, kind: "food", name, price, text, effect });
const hat = (id: string, name: string, price: number, text: string, event?: EventId): ItemDef => ({ id, kind: "hat", name, price, text, event });
const decor = (id: string, name: string, price: number, text: string): ItemDef => ({ id, kind: "decor", name, price, text });

export const ITEMS: ItemDef[] = [
  food("manzana", "Manzana", 6, "Ligera y fresca.", { hunger: 18, happiness: 6, health: 4 }),
  food("sushi", "Sushi", 14, "Llena sin empachar.", { hunger: 30, happiness: 10 }),
  food("ramen", "Ramen", 16, "Calienta y da energía.", { hunger: 34, happiness: 8, energy: 10 }),
  food("pizza", "Pizza", 15, "Una porción muy generosa.", { hunger: 38, happiness: 10 }),
  food("helado", "Helado", 10, "Mucha alegría y poca comida.", { hunger: 8, happiness: 22 }),
  food("tarta", "Tarta de fresa", 18, "Para celebrar.", { hunger: 20, happiness: 26 }),
  food("pescado", "Pescado asado", 13, "Recién salido de la playa.", { hunger: 32, happiness: 8, health: 4 }),
  food("queso", "Queso", 9, "Curado y sabroso.", { hunger: 22, happiness: 9 }),

  { id: "vitaminas", kind: "tool", name: "Vitaminas", price: 24, text: "Sube la salud y quita la enfermedad.", effect: { health: 45 } },
  { id: "peluche", kind: "tool", name: "Peluche", price: 20, text: "Un abrazo que alegra mucho.", effect: { happiness: 40 } },
  { id: "bebida", kind: "tool", name: "Bebida energética", price: 22, text: "Recupera energía sin siesta.", effect: { energy: 45 } },

  hat("lazo", "Lazo rojo", 60, "Clásico y coqueto."),
  hat("sombrero_paja", "Sombrero de paja", 75, "Para días de sol."),
  hat("gorra", "Gorra", 70, "Con la visera hacia delante."),
  hat("corona_flores", "Corona de flores", 90, "Huele a primavera."),
  hat("chistera", "Chistera", 120, "Elegancia de fiesta."),
  hat("corona", "Corona dorada", 220, "Digna de la realeza."),
  hat("gorro_navidad", "Gorro de invierno", 80, "Solo en las Fiestas de invierno.", "navidad"),
  hat("calabaza", "Calabaza", 80, "Solo en la Noche de las calabazas.", "halloween"),

  decor("farola", "Farola", 70, "Se enciende de noche."),
  decor("banco", "Banco de madera", 60, "Para sentarse a mirar el cielo."),
  decor("fuente", "Fuente", 140, "Con agua en movimiento."),
  decor("columpio", "Columpio", 110, "Se mece con el viento."),
  decor("tienda", "Tienda de campaña", 120, "Una casita para acampar."),
  decor("molinillo", "Molinillo", 50, "Gira sin parar."),
  decor("globos", "Globos", 55, "Cuatro globos de colores."),
  decor("jardinera", "Jardinera", 45, "Flores que nunca se marchitan."),

  { id: "huevo_brillante", kind: "egg", name: "Huevo brillante", price: 180, text: "Linaje sorpresa y 50 % de probabilidad de color raro." },
];

export const ITEMS_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const FOOD_IDS = ITEMS.filter((i) => i.kind === "food").map((i) => i.id);

/** Huecos para muebles en cada isla. */
export const DECOR_SLOTS = 3;
export const SLOT_LABELS = ["Izquierda", "Fondo", "Derecha"];

export const START_COINS = 40;
/** Tope diario de monedas ganadas en minijuegos. */
export const GAME_COINS_PER_DAY = 80;

export function coinsForGame(won: boolean, score: number): number {
  return (won ? 8 : 3) + Math.min(8, Math.floor(Math.max(0, score) / 4));
}
