import type { EggLineageChoice, LineageId, SpeciesDef, Stage } from "./types";

export const LINEAGE_ORDER: LineageId[] = [
  "aves",
  "conejos",
  "roedores",
  "cachorros",
  "clasica",
];

export const LINEAGE_LABELS: Record<LineageId, string> = {
  aves: "Aves",
  conejos: "Conejos",
  roedores: "Roedores",
  cachorros: "Cachorros",
  clasica: "Fantasía",
};

export const EGG_SPECIES: SpeciesDef = {
  id: "egg",
  name: "Huevo Misterioso",
  stage: "egg",
  lineage: "clasica",
  title: "Latido Inicial",
  description:
    "Un huevo tibio pintado con motas pastel. Toca o dale calor para ayudarle a nacer antes.",
  hint: "Inicio de toda aventura.",
  primaryColor: "#fff8ee",
  accentColor: "#ff7fa8",
  element: "Misterio",
  order: 0,
};

export const EGG_SPECIES_BY_ID: Record<string, SpeciesDef> = {
  egg: EGG_SPECIES,
  egg_aves: {
    id: "egg_aves",
    name: "Huevo de Granja",
    stage: "egg",
    lineage: "aves",
    title: "Nido Tibio",
    description:
      "Un huevo cremoso con manchitas doradas y coral. Algo emplumado pía dentro.",
    hint: "Elige la línea Aves al incubar.",
    primaryColor: "#fff7dc",
    accentColor: "#ff9f43",
    element: "Pluma",
    order: 0,
  },
  egg_conejos: {
    id: "egg_conejos",
    name: "Huevo de Pradera",
    stage: "egg",
    lineage: "conejos",
    title: "Brinco Suave",
    description:
      "Un huevo rosado con pintas verde menta que da pequeños saltitos.",
    hint: "Elige la línea Conejos al incubar.",
    primaryColor: "#fff1f6",
    accentColor: "#ff8cb8",
    element: "Pradera",
    order: 0,
  },
  egg_roedores: {
    id: "egg_roedores",
    name: "Huevo de Madriguera",
    stage: "egg",
    lineage: "roedores",
    title: "Bigotes Curiosos",
    description:
      "Un huevo avellana con motitas miel y crema. Se oye un pequeño roer.",
    hint: "Elige la línea Roedores al incubar.",
    primaryColor: "#f7ecd9",
    accentColor: "#d99252",
    element: "Tierra",
    order: 0,
  },
  egg_cachorros: {
    id: "egg_cachorros",
    name: "Huevo de Hogar",
    stage: "egg",
    lineage: "cachorros",
    title: "Huella Alegre",
    description:
      "Un huevo celeste con huellitas cálidas. Late rápido cuando lo saludas.",
    hint: "Elige la línea Cachorros al incubar.",
    primaryColor: "#eef6ff",
    accentColor: "#5aa9e6",
    element: "Hogar",
    order: 0,
  },
  egg_clasica: {
    id: "egg_clasica",
    name: "Huevo Místico",
    stage: "egg",
    lineage: "clasica",
    title: "Brillo Estelar",
    description:
      "Un huevo pastel con chispas brillantes que guarda criaturas fantásticas.",
    hint: "Elige la línea Fantasía al incubar.",
    primaryColor: "#fff8ee",
    accentColor: "#ff7fa8",
    element: "Estrella",
    order: 0,
  },
};

const EGG_ID_BY_LINEAGE: Record<LineageId, string> = {
  aves: "egg_aves",
  conejos: "egg_conejos",
  roedores: "egg_roedores",
  cachorros: "egg_cachorros",
  clasica: "egg_clasica",
};

const BABY_BY_EGG_ID: Record<string, string> = {
  egg: "pipo",
  egg_clasica: "pipo",
  egg_aves: "pollito",
  egg_conejos: "gazapo",
  egg_roedores: "ratoncito",
  egg_cachorros: "cachorrito",
};

export function getEggSpeciesIdForLineage(choice: EggLineageChoice = "random"): string {
  if (choice === "random") {
    const pick = LINEAGE_ORDER[Math.floor(Math.random() * LINEAGE_ORDER.length)];
    return EGG_ID_BY_LINEAGE[pick];
  }
  return EGG_ID_BY_LINEAGE[choice] ?? "egg_clasica";
}

export function getBabySpeciesForEgg(eggSpeciesId: string): string {
  return BABY_BY_EGG_ID[eggSpeciesId] ?? "pipo";
}

/**
 * 48 criaturas evolutivas en 5 líneas (+ 6 huevos = 54 sprites en total):
 * - Aves (Pollos y Aves): 8 especies
 * - Conejos (Conejos y Liebres): 8 especies
 * - Roedores (Ratones y Roedores): 8 especies
 * - Cachorros (Perros, Gatos y Osos): 8 especies
 * - Fantasía (Línea clásica Tamago): 16 especies
 */
export const SPECIES_CATALOG: SpeciesDef[] = [
  // ── LÍNEA CLÁSICA / FANTASÍA (16) ───────────────────────────────
  {
    id: "pipo",
    name: "Pipo",
    stage: "baby",
    lineage: "clasica",
    title: "Brote Curioso",
    description:
      "Acaba de romper el cascarón. Necesita cariño, comidas a tiempo y que mantengas todo limpio.",
    hint: "Eclosiona un Huevo Místico o Sorpresa.",
    primaryColor: "#ffe08a",
    accentColor: "#ff8c6b",
    element: "Luz",
    order: 1,
  },
  {
    id: "lumi",
    name: "Lumi",
    stage: "child",
    lineage: "clasica",
    title: "Pequeño Destello",
    description:
      "Radiante y juguetón. Crece así cuando recibe cuidado excelente desde bebé.",
    hint: "Fantasía: evoluciona desde Pipo con cuidado excelente.",
    primaryColor: "#fff099",
    accentColor: "#ff8cb8",
    element: "Estrella",
    order: 2,
  },
  {
    id: "moko",
    name: "Moko",
    stage: "child",
    lineage: "clasica",
    title: "Bolita de Nube",
    description:
      "Tranquilo, curioso y siempre hambriento. Resultado de un cuidado equilibrado.",
    hint: "Fantasía: evoluciona desde Pipo con cuidado normal.",
    primaryColor: "#9ee5cf",
    accentColor: "#5aa9e6",
    element: "Brisa",
    order: 3,
  },
  {
    id: "grum",
    name: "Grum",
    stage: "child",
    lineage: "clasica",
    title: "Pequeño Gruñón",
    description:
      "Tiene cara de pocos amigos, pero se alegra enseguida si lo cuidas con constancia.",
    hint: "Fantasía: evoluciona desde Pipo tras varios descuidos.",
    primaryColor: "#b89cf5",
    accentColor: "#ff7aa2",
    element: "Sombra",
    order: 4,
  },
  {
    id: "chispa",
    name: "Chispa",
    stage: "teen",
    lineage: "clasica",
    title: "Velocista Alegre",
    description:
      "No para de saltar y retarte a minijuegos. Adora las carreras y las estrellas fugaces.",
    hint: "Fantasía: adolescente jugando mucho y sin descuidarlo.",
    primaryColor: "#ffbe5c",
    accentColor: "#ff5c6c",
    element: "Fuego",
    order: 5,
  },
  {
    id: "nubea",
    name: "Nubea",
    stage: "teen",
    lineage: "clasica",
    title: "Espíritu Sereno",
    description:
      "Armoniosa y delicada. Prefiere rutinas sanas, buena higiene y siestas tranquilas.",
    hint: "Fantasía: adolescente con cuidado normal o excelente y equilibrado.",
    primaryColor: "#a6e1fa",
    accentColor: "#ffffff",
    element: "Cielo",
    order: 6,
  },
  {
    id: "bubu",
    name: "Bubu",
    stage: "teen",
    lineage: "clasica",
    title: "Catador de Dulces",
    description:
      "Redondito y sonriente. Su misión secreta es probar todos los snacks del mundo.",
    hint: "Fantasía: adolescente dando varios snacks sin descuidarlo.",
    primaryColor: "#ffa8d1",
    accentColor: "#ffdc5c",
    element: "Dulce",
    order: 7,
  },
  {
    id: "umbra",
    name: "Umbra",
    stage: "teen",
    lineage: "clasica",
    title: "Aprendiz Nocturno",
    description:
      "Misterioso y algo desordenado, aunque muy fiel a quien no se rinde con él.",
    hint: "Fantasía: adolescente acumulando descuidos.",
    primaryColor: "#6d76c4",
    accentColor: "#8ef6e4",
    element: "Noche",
    order: 8,
  },
  {
    id: "drako",
    name: "Drako",
    stage: "adult",
    lineage: "clasica",
    title: "Dragón Estelar",
    description:
      "Un guardián legendario de escamas turquesa y alas doradas. Cumbre de la disciplina y el juego.",
    hint: "Fantasía: adulto excelente y muy juguetón.",
    primaryColor: "#53d8c4",
    accentColor: "#ffd166",
    element: "Cosmos",
    order: 9,
  },
  {
    id: "ignis",
    name: "Ignis",
    stage: "adult",
    lineage: "clasica",
    title: "Zorro Solar",
    description:
      "Ágil y brillante como un atardecer. Su cola chisporrotea cada vez que gana un minijuego.",
    hint: "Fantasía: adulto normal y juguetón.",
    primaryColor: "#ff8552",
    accentColor: "#ffe066",
    element: "Solar",
    order: 10,
  },
  {
    id: "axol",
    name: "Axol",
    stage: "adult",
    lineage: "clasica",
    title: "Ajolote Cristal",
    description:
      "Sereno, luminoso y casi mágico. Solo aparece con rutinas impecables y buena alimentación.",
    hint: "Fantasía: adulto excelente y equilibrado, limpiando tanto como alimentas.",
    primaryColor: "#ff99c8",
    accentColor: "#72efdd",
    element: "Agua",
    order: 11,
  },
  {
    id: "nimbo",
    name: "Nimbo",
    stage: "adult",
    lineage: "clasica",
    title: "Gato Nube",
    description:
      "Flota suavemente mientras ronronea. Amante del orden, las comidas nutritivas y los mimos.",
    hint: "Fantasía: adulto excelente y equilibrado, con más comidas que limpiezas.",
    primaryColor: "#e2f0ff",
    accentColor: "#ff9ebb",
    element: "Nube",
    order: 12,
  },
  {
    id: "buhos",
    name: "Búhos",
    stage: "adult",
    lineage: "clasica",
    title: "Búho Sabio",
    description:
      "Custodia los secretos del Bestiario bajo sus plumas índigo. Adora las siestas puntuales.",
    hint: "Fantasía: adulto normal y equilibrado.",
    primaryColor: "#6c8ebf",
    accentColor: "#f7d488",
    element: "Sabiduría",
    order: 13,
  },
  {
    id: "slime_rey",
    name: "Slime Real",
    stage: "adult",
    lineage: "clasica",
    title: "Majestad Gelatinosa",
    description:
      "Coronado de oro tras una vida llena de snacks deliciosos. Rebota con enorme orgullo.",
    hint: "Fantasía: adulto glotón con cuidado normal o excelente.",
    primaryColor: "#69db7c",
    accentColor: "#ffd43b",
    element: "Gelatina",
    order: 14,
  },
  {
    id: "sombro",
    name: "Sombro",
    stage: "adult",
    lineage: "clasica",
    title: "Fantasma Dormilón",
    description:
      "Un espíritu travieso que duerme de día y susurra melodías retro al anochecer.",
    hint: "Fantasía: adulto con descuidos y estilo equilibrado.",
    primaryColor: "#b5b9ff",
    accentColor: "#ff92d0",
    element: "Espectro",
    order: 15,
  },
  {
    id: "mapache",
    name: "Mapache",
    stage: "adult",
    lineage: "clasica",
    title: "Bandido Travieso",
    description:
      "Siempre buscando travesuras y botines de comida. Nadie resiste su máscara simpática.",
    hint: "Fantasía: adulto con descuidos y estilo juguetón o glotón.",
    primaryColor: "#9c8978",
    accentColor: "#f0d9b5",
    element: "Bosque",
    order: 16,
  },

  // ── LÍNEA AVES / POLLOS (8) ──────────────────────────────────────
  {
    id: "pollito",
    name: "Pollito",
    stage: "baby",
    lineage: "aves",
    title: "Plumón Dorado",
    description:
      "Recién salido del Huevo de Granja. Pía alegre cada vez que le das semillas.",
    hint: "Eclosiona un Huevo de Granja (línea Aves).",
    primaryColor: "#ffe066",
    accentColor: "#ff922b",
    element: "Pluma",
    order: 17,
  },
  {
    id: "pato",
    name: "Patito",
    stage: "child",
    lineage: "aves",
    title: "Amante del Charco",
    description:
      "Redondito, limpio y muy simpático. Sale si cuidas bien a tu Pollito.",
    hint: "Aves: evoluciona desde Pollito con cuidado normal o excelente.",
    primaryColor: "#ffd43b",
    accentColor: "#74c0fc",
    element: "Agua",
    order: 18,
  },
  {
    id: "polluelo",
    name: "Polluelo",
    stage: "child",
    lineage: "aves",
    title: "Pluma Rebelde",
    description:
      "Algo despeinado y travieso, pero con un corazón enorme.",
    hint: "Aves: evoluciona desde Pollito tras varios descuidos.",
    primaryColor: "#f4b97c",
    accentColor: "#e8590c",
    element: "Granja",
    order: 19,
  },
  {
    id: "halcon",
    name: "Halcón",
    stage: "teen",
    lineage: "aves",
    title: "Vuelo Veloz",
    description:
      "Ágil y atento. Entrena sus alas jugando muchos minijuegos contigo.",
    hint: "Aves: adolescente con estilo juguetón.",
    primaryColor: "#a68a64",
    accentColor: "#ffd166",
    element: "Viento",
    order: 20,
  },
  {
    id: "gallina",
    name: "Gallina",
    stage: "teen",
    lineage: "aves",
    title: "Reina del Corral",
    description:
      "Tranquila y cariñosa. Prefiere las comidas nutritivas y la siesta puntual.",
    hint: "Aves: adolescente con estilo equilibrado o glotón.",
    primaryColor: "#fff4e6",
    accentColor: "#ff6b6b",
    element: "Granja",
    order: 21,
  },
  {
    id: "gallo_rey",
    name: "Gallo Rey",
    stage: "adult",
    lineage: "aves",
    title: "Campeón del Alba",
    description:
      "Cresta brillante y plumas doradas. Despierta al mundo con energía imparable.",
    hint: "Aves: adulto de cuidado excelente y estilo juguetón.",
    primaryColor: "#ff9f43",
    accentColor: "#ff4d6d",
    element: "Sol",
    order: 22,
  },
  {
    id: "pavo_real",
    name: "Pavo Real",
    stage: "adult",
    lineage: "aves",
    title: "Abanico Zafiro",
    description:
      "Elegante y resplandeciente. Solo despliega su cola ante un cuidado impecable.",
    hint: "Aves: adulto de cuidado excelente y estilo equilibrado o glotón.",
    primaryColor: "#2ec4b6",
    accentColor: "#ffd166",
    element: "Joya",
    order: 23,
  },
  {
    id: "pinguino",
    name: "Pingüino",
    stage: "adult",
    lineage: "aves",
    title: "Patinador Feliz",
    description:
      "Desliza su pancita blanca por toda la pantalla con enorme ternura.",
    hint: "Aves: adulto con cuidado normal o tras algunos descuidos.",
    primaryColor: "#495057",
    accentColor: "#74c0fc",
    element: "Hielo",
    order: 24,
  },

  // ── LÍNEA CONEJOS (8) ────────────────────────────────────────────
  {
    id: "gazapo",
    name: "Gazapo",
    stage: "baby",
    lineage: "conejos",
    title: "Orejas Tiernas",
    description:
      "Diminuto y algodonoso. Da brincos cortos cada vez que te ve llegar.",
    hint: "Eclosiona un Huevo de Pradera (línea Conejos).",
    primaryColor: "#ffe3ec",
    accentColor: "#ff8cb8",
    element: "Pradera",
    order: 25,
  },
  {
    id: "conejo_miel",
    name: "Conejo Miel",
    stage: "child",
    lineage: "conejos",
    title: "Brinco Dulce",
    description:
      "Pelaje acaramelado y sonrisa suave. Le encantan las siestas al sol.",
    hint: "Conejos: evoluciona desde Gazapo con cuidado normal o excelente.",
    primaryColor: "#f3c596",
    accentColor: "#fff4e6",
    element: "Miel",
    order: 26,
  },
  {
    id: "conejo_lop",
    name: "Orejudo",
    stage: "child",
    lineage: "conejos",
    title: "Orejas Caídas",
    description:
      "Sus largas orejas se arrastran un poco cuando corre, pero es adorable.",
    hint: "Conejos: evoluciona desde Gazapo tras varios descuidos.",
    primaryColor: "#d0bfff",
    accentColor: "#ff9ebb",
    element: "Algodón",
    order: 27,
  },
  {
    id: "liebre",
    name: "Liebre",
    stage: "teen",
    lineage: "conejos",
    title: "Salto Relámpago",
    description:
      "Velocista de la pradera que no se pierde un solo minijuego.",
    hint: "Conejos: adolescente con estilo juguetón.",
    primaryColor: "#e0b084",
    accentColor: "#ff7f50",
    element: "Viento",
    order: 28,
  },
  {
    id: "conejo_nieve",
    name: "Copo",
    stage: "teen",
    lineage: "conejos",
    title: "Conejo de Nieve",
    description:
      "Suave como un copo de invierno. Adora el orden y las comidas frescas.",
    hint: "Conejos: adolescente con estilo equilibrado o glotón.",
    primaryColor: "#f1f7ff",
    accentColor: "#ffb3d1",
    element: "Nieve",
    order: 29,
  },
  {
    id: "conejo_luna",
    name: "Conejo Lunar",
    stage: "adult",
    lineage: "conejos",
    title: "Guardián del Brillo",
    description:
      "Pelaje plateado y aureola de estrella. Aparece con un cuidado excelente.",
    hint: "Conejos: adulto de cuidado excelente.",
    primaryColor: "#e5dbff",
    accentColor: "#ffd43b",
    element: "Luna",
    order: 30,
  },
  {
    id: "conejo_zanahoria",
    name: "Conejo Chef",
    stage: "adult",
    lineage: "conejos",
    title: "Rey de los Snacks",
    description:
      "Siempre lleva su zanahoria favorita y presume sus orejas erguidas.",
    hint: "Conejos: adulto glotón o normal equilibrado.",
    primaryColor: "#ffd8a8",
    accentColor: "#ff7f24",
    element: "Huerta",
    order: 31,
  },
  {
    id: "conejo_bosque",
    name: "Liebre Silvestre",
    stage: "adult",
    lineage: "conejos",
    title: "Explorador Verde",
    description:
      "Independiente y valiente. Conoce todos los atajos del bosque.",
    hint: "Conejos: adulto con cuidado normal juguetón o descuidos.",
    primaryColor: "#c29b78",
    accentColor: "#69db7c",
    element: "Bosque",
    order: 32,
  },

  // ── LÍNEA ROEDORES / RATONES (8) ─────────────────────────────────
  {
    id: "ratoncito",
    name: "Ratoncito",
    stage: "baby",
    lineage: "roedores",
    title: "Orejas Redondas",
    description:
      "Pequeño, curioso y muy limpio. Le encanta esconder miguitas.",
    hint: "Eclosiona un Huevo de Madriguera (línea Roedores).",
    primaryColor: "#cfd8dc",
    accentColor: "#ff9ebb",
    element: "Tierra",
    order: 33,
  },
  {
    id: "hamster",
    name: "Hámster",
    stage: "child",
    lineage: "roedores",
    title: "Mofletes Llenos",
    description:
      "Redondito como una nuez. Siempre guarda algo rico en sus mejillas.",
    hint: "Roedores: evoluciona desde Ratoncito con cuidado normal o excelente.",
    primaryColor: "#f7c88d",
    accentColor: "#fff3e0",
    element: "Semilla",
    order: 34,
  },
  {
    id: "raton_pillo",
    name: "Ratón Pillo",
    stage: "child",
    lineage: "roedores",
    title: "Explorador Gris",
    description:
      "Se escabulle por todas partes buscando una aventura (o queso).",
    hint: "Roedores: evoluciona desde Ratoncito tras varios descuidos.",
    primaryColor: "#9aa5b1",
    accentColor: "#ff85b3",
    element: "Sombra",
    order: 35,
  },
  {
    id: "ardilla",
    name: "Ardilla",
    stage: "teen",
    lineage: "roedores",
    title: "Cola de Fuego",
    description:
      "Sube y baja a toda velocidad. Adora atrapar estrellas contigo.",
    hint: "Roedores: adolescente con estilo juguetón.",
    primaryColor: "#e07a5f",
    accentColor: "#f4d35e",
    element: "Bosque",
    order: 36,
  },
  {
    id: "erizo",
    name: "Erizo",
    stage: "teen",
    lineage: "roedores",
    title: "Púas Suaves",
    description:
      "Tímido al principio, pero se enrolla feliz cuando le das cariño.",
    hint: "Roedores: adolescente con estilo equilibrado o glotón.",
    primaryColor: "#b89f8d",
    accentColor: "#ffccd5",
    element: "Tierra",
    order: 37,
  },
  {
    id: "capibara",
    name: "Capibara",
    stage: "adult",
    lineage: "roedores",
    title: "Maestro Zen",
    description:
      "Tranquilo, amable y con una naranja en la cabeza. Cumbre del buen cuidado.",
    hint: "Roedores: adulto de cuidado excelente.",
    primaryColor: "#c58f65",
    accentColor: "#ff922b",
    element: "Calma",
    order: 38,
  },
  {
    id: "raton_queso",
    name: "Ratón Gourmet",
    stage: "adult",
    lineage: "roedores",
    title: "Catador de Queso",
    description:
      "No se separa de su rebanada dorada. Experto en dulces y snacks.",
    hint: "Roedores: adulto glotón o normal equilibrado.",
    primaryColor: "#b8c2cc",
    accentColor: "#ffd43b",
    element: "Queso",
    order: 39,
  },
  {
    id: "chinchilla",
    name: "Chinchilla",
    stage: "adult",
    lineage: "roedores",
    title: "Nube de Terciopelo",
    description:
      "Suave, orgullosa y amante de los baños de polvo limpio.",
    hint: "Roedores: adulto con cuidado normal juguetón o descuidos.",
    primaryColor: "#dee2e6",
    accentColor: "#ff99c8",
    element: "Nube",
    order: 40,
  },

  // ── LÍNEA CACHORROS / PERROS, GATOS Y OSOS (8) ───────────────────
  {
    id: "cachorrito",
    name: "Cachorrito",
    stage: "baby",
    lineage: "cachorros",
    title: "Patitas Alegres",
    description:
      "Mueve la cola sin parar desde que sale del Huevo de Hogar.",
    hint: "Eclosiona un Huevo de Hogar (línea Cachorros).",
    primaryColor: "#f2c6a0",
    accentColor: "#a66c44",
    element: "Hogar",
    order: 41,
  },
  {
    id: "perrito_shiba",
    name: "Shiba",
    stage: "child",
    lineage: "cachorros",
    title: "Sonrisa Dorada",
    description:
      "Fiel, entusiasta y siempre listo para dar un paseo.",
    hint: "Cachorros: evoluciona desde Cachorrito con cuidado normal o excelente.",
    primaryColor: "#f4a261",
    accentColor: "#fff8ee",
    element: "Sol",
    order: 42,
  },
  {
    id: "gatito_michi",
    name: "Michi",
    stage: "child",
    lineage: "cachorros",
    title: "Bigotes Traviesos",
    description:
      "Ronronea fuerte cuando lo limpias y duerme donde quiere.",
    hint: "Cachorros: evoluciona desde Cachorrito tras varios descuidos.",
    primaryColor: "#ced4da",
    accentColor: "#ff9ebb",
    element: "Hogar",
    order: 43,
  },
  {
    id: "corgi",
    name: "Corgi",
    stage: "teen",
    lineage: "cachorros",
    title: "Salto Cortito",
    description:
      "Orejas grandes, patitas rápidas y corazón gigante para los juegos.",
    hint: "Cachorros: adolescente con estilo juguetón.",
    primaryColor: "#f7b267",
    accentColor: "#ffffff",
    element: "Alegría",
    order: 44,
  },
  {
    id: "gatito_calico",
    name: "Calicó",
    stage: "teen",
    lineage: "cachorros",
    title: "Manchitas de Suerte",
    description:
      "Elegante y mimosa, le encantan las caricias y el orden.",
    hint: "Cachorros: adolescente con estilo equilibrado o glotón.",
    primaryColor: "#fff8ee",
    accentColor: "#f4a261",
    element: "Suerte",
    order: 45,
  },
  {
    id: "lobo_nieve",
    name: "Husky",
    stage: "adult",
    lineage: "cachorros",
    title: "Espíritu Ártico",
    description:
      "Noble, veloz y con mirada celeste. Resultado de un gran entrenamiento.",
    hint: "Cachorros: adulto de cuidado excelente y estilo juguetón.",
    primaryColor: "#adb5bd",
    accentColor: "#74c0fc",
    element: "Nieve",
    order: 46,
  },
  {
    id: "panda_oso",
    name: "Panda",
    stage: "adult",
    lineage: "cachorros",
    title: "Amigo Bambú",
    description:
      "Abrazable y tranquilo. Se lleva genial con las comidas y los snacks.",
    hint: "Cachorros: adulto excelente o glotón.",
    primaryColor: "#f8f9fa",
    accentColor: "#343a40",
    element: "Bambú",
    order: 47,
  },
  {
    id: "tigre_mini",
    name: "Tigre",
    stage: "adult",
    lineage: "cachorros",
    title: "Rugido Tierno",
    description:
      "Rayas vibrantes y espíritu indomable, aunque le encanta echar siestas.",
    hint: "Cachorros: adulto con cuidado normal o descuidos.",
    primaryColor: "#ff922b",
    accentColor: "#343a40",
    element: "Fuego",
    order: 48,
  },
];

export const SPECIES_BY_ID: Record<string, SpeciesDef> = Object.fromEntries(
  [...Object.values(EGG_SPECIES_BY_ID), ...SPECIES_CATALOG].map((species) => [
    species.id,
    species,
  ])
);

export function getSpecies(speciesId: string): SpeciesDef {
  return SPECIES_BY_ID[speciesId] ?? EGG_SPECIES;
}

export function getSpeciesByStage(stage: Stage): SpeciesDef[] {
  if (stage === "egg") return [EGG_SPECIES];
  return SPECIES_CATALOG.filter((s) => s.stage === stage);
}

export const STAGE_LABELS: Record<Stage, string> = {
  egg: "Huevo",
  baby: "Bebé",
  child: "Niño",
  teen: "Adolescente",
  adult: "Adulto",
};
