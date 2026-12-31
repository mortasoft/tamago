import type { SpeciesDef, Stage } from "./types";

export const EGG_SPECIES: SpeciesDef = {
  id: "egg",
  name: "Huevo Misterioso",
  stage: "egg",
  title: "Latido Inicial",
  description:
    "Un huevo tibio pintado con motas pastel. Toca o dale calor para ayudarle a nacer antes.",
  hint: "Inicio de toda aventura.",
  primaryColor: "#fff8ee",
  accentColor: "#ff7fa8",
  element: "Misterio",
  order: 0,
};

/**
 * 16 criaturas evolutivas (+ Huevo = 17 sprites en total).
 * Árbol: Huevo (1) → Bebé (1) → Niño (3) → Adolescente (4) → Adulto (8)
 */
export const SPECIES_CATALOG: SpeciesDef[] = [
  // Bebé (1)
  {
    id: "pipo",
    name: "Pipo",
    stage: "baby",
    title: "Brote Curioso",
    description:
      "Acaba de romper el cascarón. Necesita cariño, comidas a tiempo y que mantengas todo limpio.",
    hint: "Eclosiona tu primer huevo.",
    primaryColor: "#ffe08a",
    accentColor: "#ff8c6b",
    element: "Luz",
    order: 1,
  },

  // Niño (3)
  {
    id: "lumi",
    name: "Lumi",
    stage: "child",
    title: "Pequeño Destello",
    description:
      "Radiante y juguetón. Crece así cuando recibe cuidado excelente desde bebé.",
    hint: "Evoluciona desde Pipo con cuidado excelente (pocos descuidos).",
    primaryColor: "#fff099",
    accentColor: "#ff8cb8",
    element: "Estrella",
    order: 2,
  },
  {
    id: "moko",
    name: "Moko",
    stage: "child",
    title: "Bolita de Nube",
    description:
      "Tranquilo, curioso y siempre hambriento. Resultado de un cuidado equilibrado.",
    hint: "Evoluciona desde Pipo con cuidado normal.",
    primaryColor: "#9ee5cf",
    accentColor: "#5aa9e6",
    element: "Brisa",
    order: 3,
  },
  {
    id: "grum",
    name: "Grum",
    stage: "child",
    title: "Pequeño Gruñón",
    description:
      "Tiene cara de pocos amigos, pero se alegra enseguida si lo cuidas con constancia.",
    hint: "Evoluciona desde Pipo tras varios descuidos.",
    primaryColor: "#b89cf5",
    accentColor: "#ff7aa2",
    element: "Sombra",
    order: 4,
  },

  // Adolescente (4)
  {
    id: "chispa",
    name: "Chispa",
    stage: "teen",
    title: "Velocista Alegre",
    description:
      "No para de saltar y retarte a minijuegos. Adora las carreras y las estrellas fugaces.",
    hint: "Llega a Adolescente jugando mucho (estilo juguetón) y sin descuidarlo.",
    primaryColor: "#ffbe5c",
    accentColor: "#ff5c6c",
    element: "Fuego",
    order: 5,
  },
  {
    id: "nubea",
    name: "Nubea",
    stage: "teen",
    title: "Espíritu Sereno",
    description:
      "Armoniosa y delicada. Prefiere rutinas sanas, buena higiene y siestas tranquilas.",
    hint: "Llega a Adolescente con cuidado normal o excelente y estilo equilibrado.",
    primaryColor: "#a6e1fa",
    accentColor: "#ffffff",
    element: "Cielo",
    order: 6,
  },
  {
    id: "bubu",
    name: "Bubu",
    stage: "teen",
    title: "Catador de Dulces",
    description:
      "Redondito y sonriente. Su misión secreta es probar todos los snacks del mundo.",
    hint: "Llega a Adolescente dando varios snacks (estilo glotón) y sin descuidarlo.",
    primaryColor: "#ffa8d1",
    accentColor: "#ffdc5c",
    element: "Dulce",
    order: 7,
  },
  {
    id: "umbra",
    name: "Umbra",
    stage: "teen",
    title: "Aprendiz Nocturno",
    description:
      "Misterioso y algo desordenado, aunque muy fiel a quien no se rinde con él.",
    hint: "Llega a Adolescente acumulando descuidos.",
    primaryColor: "#6d76c4",
    accentColor: "#8ef6e4",
    element: "Noche",
    order: 8,
  },

  // Adulto (8)
  {
    id: "drako",
    name: "Drako",
    stage: "adult",
    title: "Dragón Estelar",
    description:
      "Un guardián legendario de escamas turquesa y alas doradas. Cumbre de la disciplina y el juego.",
    hint: "Adulto de cuidado excelente y estilo muy juguetón.",
    primaryColor: "#53d8c4",
    accentColor: "#ffd166",
    element: "Cosmos",
    order: 9,
  },
  {
    id: "ignis",
    name: "Ignis",
    stage: "adult",
    title: "Zorro Solar",
    description:
      "Ágil y brillante como un atardecer. Su cola chisporrotea cada vez que gana un minijuego.",
    hint: "Adulto de cuidado normal y estilo juguetón.",
    primaryColor: "#ff8552",
    accentColor: "#ffe066",
    element: "Solar",
    order: 10,
  },
  {
    id: "axol",
    name: "Axol",
    stage: "adult",
    title: "Ajolote Cristal",
    description:
      "Sereno, luminoso y casi mágico. Solo aparece con rutinas impecables y buena alimentación.",
    hint: "Adulto de cuidado excelente y estilo equilibrado, limpiando tanto como alimentas.",
    primaryColor: "#ff99c8",
    accentColor: "#72efdd",
    element: "Agua",
    order: 11,
  },
  {
    id: "nimbo",
    name: "Nimbo",
    stage: "adult",
    title: "Gato Nube",
    description:
      "Flota suavemente mientras ronronea. Amante del orden, las comidas nutritivas y los mimos.",
    hint: "Adulto de cuidado excelente y estilo equilibrado, con más comidas que limpiezas.",
    primaryColor: "#e2f0ff",
    accentColor: "#ff9ebb",
    element: "Nube",
    order: 12,
  },
  {
    id: "buhos",
    name: "Búhos",
    stage: "adult",
    title: "Búho Sabio",
    description:
      "Custodia los secretos del Bestiario bajo sus plumas índigo. Adora las siestas puntuales.",
    hint: "Adulto de cuidado normal y estilo equilibrado.",
    primaryColor: "#6c8ebf",
    accentColor: "#f7d488",
    element: "Sabiduría",
    order: 13,
  },
  {
    id: "slime_rey",
    name: "Slime Real",
    stage: "adult",
    title: "Majestad Gelatinosa",
    description:
      "Coronado de oro tras una vida llena de snacks deliciosos. Rebota con enorme orgullo.",
    hint: "Adulto de estilo glotón (muchos snacks) con cuidado normal o excelente.",
    primaryColor: "#69db7c",
    accentColor: "#ffd43b",
    element: "Gelatina",
    order: 14,
  },
  {
    id: "sombro",
    name: "Sombro",
    stage: "adult",
    title: "Fantasma Dormilón",
    description:
      "Un espíritu travieso que duerme de día y susurra melodías retro al anochecer.",
    hint: "Adulto tras varios descuidos con estilo equilibrado.",
    primaryColor: "#b5b9ff",
    accentColor: "#ff92d0",
    element: "Espectro",
    order: 15,
  },
  {
    id: "mapache",
    name: "Mapache",
    stage: "adult",
    title: "Bandido Travieso",
    description:
      "Siempre buscando travesuras y botines de comida. Nadie resiste su máscara simpática.",
    hint: "Adulto con descuidos y estilo juguetón o glotón.",
    primaryColor: "#9c8978",
    accentColor: "#f0d9b5",
    element: "Bosque",
    order: 16,
  },
];

export const SPECIES_BY_ID: Record<string, SpeciesDef> = Object.fromEntries(
  [EGG_SPECIES, ...SPECIES_CATALOG].map((species) => [species.id, species])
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
