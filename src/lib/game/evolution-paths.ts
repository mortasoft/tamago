import { nextSpeciesFor, STAGE_EVOLUTION_REQUIREMENTS, type CareTier, type PetStyle } from "./simulation";
import { getBabySpeciesForEgg, getEggSpeciesIdForLineage } from "./species";
import type { LineageId, Stage } from "./types";

const CARES: CareTier[] = ["excellent", "normal", "poor"];
const STYLES: PetStyle[] = ["playful", "balanced", "glutton"];
const CARE_TEXT: Record<CareTier, string> = { excellent: "excelente", normal: "normal", poor: "con descuidos" };
const STYLE_TEXT: Record<PetStyle, string> = { playful: "juguetona", balanced: "equilibrada", glutton: "glotona" };
const either = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} o ${words.at(-1)}`);

export interface EvolutionOption {
  id: string;
  /** Cómo hay que cuidarla para llegar a esta forma. */
  when: string[];
}

export interface EvolutionStep {
  stage: Stage;
  /** Lo que hace falta para entrar en esta etapa. */
  needs: string | null;
  options: EvolutionOption[];
}

interface Case {
  care: CareTier;
  style: PetStyle;
  tidy: boolean;
}

function describe(cases: Case[]): string[] {
  // Junta los cuidados que aceptan los mismos estilos para no repetir la frase.
  const groups = new Map<string, { cares: CareTier[]; styles: PetStyle[]; tidy: boolean[] }>();
  for (const care of CARES) {
    const mine = cases.filter((c) => c.care === care);
    if (!mine.length) continue;
    const styles = STYLES.filter((s) => mine.some((c) => c.style === s));
    const tidy = [true, false].filter((v) => mine.some((c) => c.tidy === v));
    const key = `${styles}|${tidy}`;
    const group = groups.get(key) ?? { cares: [], styles, tidy };
    group.cares.push(care);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ cares, styles, tidy }) => {
    const parts: string[] = [];
    if (cares.length < CARES.length) parts.push(`Cuidado ${either(cares.map((c) => CARE_TEXT[c]))}`);
    if (styles.length < STYLES.length) parts.push(either(styles.map((s) => STYLE_TEXT[s])));
    if (tidy.length === 1) parts.push(tidy[0] ? "limpiando tanto como alimentas" : "con más comidas que limpiezas");
    const text = parts.join(", ") || "Siempre";
    return text[0].toUpperCase() + text.slice(1);
  });
}

/** Línea evolutiva completa, sacada de las reglas del juego probando cada forma de cuidar. */
export function evolutionPath(lineage: LineageId): EvolutionStep[] {
  const egg = getEggSpeciesIdForLineage(lineage);
  const steps: EvolutionStep[] = [
    { stage: "egg", needs: null, options: [{ id: egg, when: [] }] },
    { stage: "baby", needs: "Al romper el cascarón", options: [{ id: getBabySpeciesForEgg(egg), when: [] }] },
  ];
  for (const [from, stage] of [["baby", "child"], ["child", "teen"], ["teen", "adult"]] as const) {
    const found = new Map<string, Case[]>();
    for (const care of CARES) {
      for (const style of STYLES) {
        for (const tidy of [true, false]) {
          const id = nextSpeciesFor(lineage, from, care, style, tidy);
          found.set(id, [...(found.get(id) ?? []), { care, style, tidy }]);
        }
      }
    }
    const { minHours, minLevel } = STAGE_EVOLUTION_REQUIREMENTS[from];
    steps.push({
      stage,
      needs: `${minHours} horas de vida en la etapa y nivel ${minLevel}`,
      options: [...found].map(([id, cases]) => ({ id, when: describe(cases) })),
    });
  }
  return steps;
}
