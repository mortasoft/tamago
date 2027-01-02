"use client";

import { useEffect, useMemo, useState } from "react";
import {
  EGG_SPECIES_BY_ID,
  LINEAGE_LABELS,
  LINEAGE_ORDER,
  SPECIES_CATALOG,
  STAGE_LABELS,
} from "@/lib/game/species";
import type { LineageId, Stage } from "@/lib/game/types";
import { CreatureSprite } from "./PixelSprite";

export type DevSimMode =
  | "advance_hours"
  | "add_xp"
  | "add_poop"
  | "make_sick"
  | "force_evo"
  | "kill"
  | "set_species"
  | "add_coins"
  | "nest_egg"
  | "ready_graduate"
  | "trip_back"
  | "write_diary";

const ALL_SELECTABLE = [
  ...Object.values(EGG_SPECIES_BY_ID),
  ...SPECIES_CATALOG,
];

const STAGE_ORDER: Stage[] = ["egg", "baby", "child", "teen", "adult"];

export function DevToolsPanel({
  currentSpeciesId,
  onSimulate,
}: {
  currentSpeciesId?: string;
  onSimulate: (mode: DevSimMode, extra?: { speciesId?: string }) => void;
}) {
  const [lineageFilter, setLineageFilter] = useState<"all" | LineageId>("all");
  const [stageFilter, setStageFilter] = useState<"all" | Stage>("all");
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>(
    currentSpeciesId ?? "pollito"
  );

  const filtered = useMemo(() => {
    return ALL_SELECTABLE.filter((s) => {
      if (lineageFilter !== "all" && s.lineage !== lineageFilter) return false;
      if (stageFilter !== "all" && s.stage !== stageFilter) return false;
      return true;
    });
  }, [lineageFilter, stageFilter]);

  useEffect(() => {
    if (filtered.length > 0 && !filtered.some((s) => s.id === selectedSpeciesId)) {
      setSelectedSpeciesId(filtered[0].id);
    }
  }, [filtered, selectedSpeciesId]);

  return (
    <details className="dev-panel">
      <summary>QA</summary>
      <div className="mt-2 space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => onSimulate("advance_hours")}
            className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
          >
            +6h tiempo
          </button>
          <button
            type="button"
            onClick={() => onSimulate("add_xp")}
            className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
          >
            +200 XP
          </button>
          <button
            type="button"
            onClick={() => onSimulate("add_poop")}
            className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
          >
            +1 Caca
          </button>
          <button
            type="button"
            onClick={() => onSimulate("make_sick")}
            className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
          >
            Enfermar
          </button>
          <button
            type="button"
            onClick={() => onSimulate("force_evo")}
            className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-2 min-h-11"
          >
            Listo Evo
          </button>
          <button
            type="button"
            onClick={() => onSimulate("kill")}
            className="rounded-lg bg-rose-700 hover:bg-rose-600 px-2 min-h-11"
          >
            Probar muerte
          </button>
          {([["add_coins", "+200 monedas"], ["nest_egg", "Poner huevo"], ["ready_graduate", "Lista graduar"], ["trip_back", "Fin de viajes"], ["write_diary", "Escribir diario"]] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onSimulate(mode)}
              className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-700 space-y-2 text-xs">
          <p className="font-pixel text-[9px] text-amber-300">
            SELECTOR DE MASCOTA
          </p>

          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Filtrar por línea"
              value={lineageFilter}
              onChange={(e) => setLineageFilter(e.target.value as "all" | LineageId)}
              className="rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-white font-bold"
            >
              <option value="all">Todas las líneas</option>
              {LINEAGE_ORDER.map((l) => (
                <option key={l} value={l}>
                  {LINEAGE_LABELS[l]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por etapa"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as "all" | Stage)}
              className="rounded-lg bg-slate-800 border border-slate-600 px-2 py-1.5 text-white font-bold"
            >
              <option value="all">Todas las etapas</option>
              {STAGE_ORDER.map((st) => (
                <option key={st} value={st}>
                  {STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-[#d4ebd0] p-1 shrink-0 border border-slate-600">
              <CreatureSprite speciesId={selectedSpeciesId} size={36} />
            </div>
            <select
              aria-label="Elegir mascota"
              value={selectedSpeciesId}
              onChange={(e) => setSelectedSpeciesId(e.target.value)}
              className="flex-1 min-w-0 rounded-lg bg-slate-800 border border-slate-600 px-2 py-2 text-white font-bold"
            >
              {filtered.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {STAGE_LABELS[s.stage]} ({LINEAGE_LABELS[s.lineage]})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={!selectedSpeciesId}
            onClick={() => onSimulate("set_species", { speciesId: selectedSpeciesId })}
            className="w-full rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2 min-h-10 disabled:opacity-50"
          >
            Aplicar mascota
          </button>
          <a
            href={`/dev/mascotas#${selectedSpeciesId}`}
            target="_blank"
            rel="noreferrer"
            className="grid w-full place-items-center rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-extrabold min-h-11"
          >
            Ver galería de mascotas
          </a>
        </div>
      </div>
    </details>
  );
}
