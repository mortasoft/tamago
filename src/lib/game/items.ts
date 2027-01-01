import type { EventId } from "./calendar";

export type ItemKind = "food" | "hat" | "decor" | "room" | "tool" | "egg" | "material";
/** Dónde va cada objeto de la casa. */
export type RoomPlace = "pared" | "suelo" | "alfombra" | "mueble" | "cuadro";

export interface ItemDef {
  id: string;
  kind: ItemKind;
  name: string;
  text: string;
  price: number;
  /** Solo se vende durante este evento. */
  event?: EventId;
  /** Solo en los objetos de la casa. */
  place?: RoomPlace;
  /** Recuerdo de expedición: no se vende, se hace con estos materiales. */
  craft?: Record<string, number>;
  effect?: { hunger?: number; happiness?: number; energy?: number; hygiene?: number; health?: number };
}

const food = (id: string, name: string, price: number, text: string, effect: ItemDef["effect"]): ItemDef => ({ id, kind: "food", name, price, text, effect });
const hat = (id: string, name: string, price: number, text: string, event?: EventId): ItemDef => ({ id, kind: "hat", name, price, text, event });
const decor = (id: string, name: string, price: number, text: string): ItemDef => ({ id, kind: "decor", name, price, text });
const room = (place: RoomPlace, id: string, name: string, price: number, text: string): ItemDef => ({ id, kind: "room", place, name, price, text });
const material = (id: string, name: string, text: string): ItemDef => ({ id, kind: "material", name, price: 0, text });
const souvenir = (place: RoomPlace, id: string, name: string, text: string, craft: Record<string, number>): ItemDef => ({ id, kind: "room", place, name, price: 0, text, craft });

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

  room("pared", "papel_rayas", "Papel de rayas", 60, "Rayas menta de arriba abajo."),
  room("pared", "papel_flores", "Papel de flores", 75, "Ramilletes sobre fondo rosa."),
  room("pared", "papel_estrellas", "Papel de estrellas", 90, "Un cielo de noche para dormir bien."),
  room("suelo", "suelo_tarima", "Tarima oscura", 60, "Tablas de nogal bien enceradas."),
  room("suelo", "suelo_baldosas", "Baldosas", 65, "Cuadros crema y azul."),
  room("suelo", "suelo_cesped", "Césped de interior", 80, "Para no echar de menos el campo."),
  room("alfombra", "alfombra_redonda", "Alfombra redonda", 45, "Tejida a mano, en tres colores."),
  room("alfombra", "alfombra_corazon", "Alfombra de corazón", 60, "Mullida y muy rosa."),
  room("alfombra", "alfombra_arcoiris", "Alfombra arcoíris", 85, "Un arcoíris entero a sus pies."),
  room("mueble", "sofa", "Sofá", 120, "Le encanta tumbarse en él."),
  room("mueble", "estanteria", "Estantería", 95, "Con cuentos y algún tesoro."),
  room("mueble", "monstera", "Planta grande", 50, "Una monstera que no hay que regar."),
  room("mueble", "pecera", "Pecera", 130, "Dos peces dan vueltas sin parar."),
  room("mueble", "piano", "Piano", 200, "Se acerca a cantar a su lado."),
  room("mueble", "tocadiscos", "Tocadiscos", 140, "Cuando lo ve, se pone a bailar."),
  room("mueble", "mesa_te", "Mesa de té", 70, "La tetera siempre está caliente."),
  room("mueble", "baul", "Baúl de juguetes", 85, "No cierra de lo lleno que está."),
  room("mueble", "lampara_lava", "Lámpara de lava", 75, "Brilla de noche."),
  room("cuadro", "cuadro_isla", "Cuadro de la isla", 40, "Un recuerdo de vuestros viajes."),
  room("cuadro", "reloj_pendulo", "Reloj de péndulo", 65, "Tictac, tictac."),
  room("cuadro", "espejo", "Espejo", 55, "Redondo y con marco dorado."),
  room("cuadro", "luces", "Guirnalda de luces", 60, "Se enciende al caer la noche."),

  material("flor_prensada", "Flor prensada", "De la Pradera."),
  material("concha", "Concha", "De la Playa."),
  material("seta_luz", "Seta luminosa", "Del Bosque de setas."),
  material("cristal_hielo", "Cristal de hielo", "De la Nieve."),
  material("polvo_lunar", "Polvo lunar", "De la Luna."),

  souvenir("cuadro", "cuadro_flores", "Cuadro de flores", "Flores de verdad tras un cristal.", { flor_prensada: 5, concha: 1 }),
  souvenir("cuadro", "movil_conchas", "Móvil de conchas", "Se balancea como si hubiera brisa.", { concha: 5, flor_prensada: 1 }),
  souvenir("mueble", "lampara_seta", "Lámpara de seta", "Ilumina el rincón de noche.", { seta_luz: 5, polvo_lunar: 1 }),
  souvenir("mueble", "bola_nieve", "Bola de nieve", "Dentro nunca deja de nevar.", { cristal_hielo: 4, concha: 2 }),
  souvenir("mueble", "telescopio", "Telescopio", "Apunta siempre a la Luna.", { polvo_lunar: 4, cristal_hielo: 2 }),

  { id: "huevo_brillante", kind: "egg", name: "Huevo brillante", price: 180, text: "Linaje sorpresa y 50 % de probabilidad de color raro." },
];

/** Lo que se puede comprar. Los materiales y los recuerdos solo salen de las expediciones. */
export const forSale = (item: ItemDef) => item.price > 0;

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
