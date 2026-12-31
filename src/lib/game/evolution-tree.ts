import { EGG_SPECIES_BY_ID, getEggSpeciesIdForLineage, STAGE_LABELS } from "./species";
import type { BestiaryEntryDTO, LineageId, Stage } from "./types";

export const STAGE_ORDER: Stage[] = ["egg", "baby", "child", "teen", "adult"];

export interface LineageNode {
  id: string;
  name: string;
  unlocked: boolean;
  isEgg: boolean;
}

export interface LineageColumn {
  stage: Stage;
  label: string;
  species: LineageNode[];
}

/** Construye las 5 columnas evolutivas (Huevo → Adulto) de un linaje para el Bestiario. */
export function buildLineageTree(entries: BestiaryEntryDTO[], lineage: LineageId): LineageColumn[] {
  const eggId = getEggSpeciesIdForLineage(lineage);
  const eggDef = EGG_SPECIES_BY_ID[eggId] ?? EGG_SPECIES_BY_ID.egg;

  return STAGE_ORDER.map((stage) => {
    if (stage === "egg") {
      return {
        stage,
        label: STAGE_LABELS.egg,
        species: [{ id: eggDef.id, name: eggDef.name, unlocked: true, isEgg: true }],
      };
    }
    const list = entries
      .filter((e) => e.lineage === lineage && e.stage === stage)
      .sort((a, b) => a.order - b.order)
      .map((e) => ({
        id: e.id,
        name: e.unlocked ? e.name : "???",
        unlocked: e.unlocked,
        isEgg: false,
      }));
    return {
      stage,
      label: STAGE_LABELS[stage],
      species: list,
    };
  });
}
