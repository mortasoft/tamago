"use client";

import { useMemo, useState } from "react";
import { LINEAGE_LABELS, LINEAGE_ORDER, STAGE_LABELS } from "@/lib/game/species";
import type { BestiaryEntryDTO, LineageId } from "@/lib/game/types";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";
import { CreatureSprite } from "./PixelSprite";

interface BestiaryResponse {
  entries: BestiaryEntryDTO[];
  unlockedCount: number;
  totalCount: number;
}

type Filter = "all" | LineageId;

export function BestiaryModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<BestiaryResponse>("/api/bestiary");
  const [selected, setSelected] = useState<BestiaryEntryDTO | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    const entries = data?.entries ?? [];
    if (filter === "all") return entries;
    return entries.filter((e) => e.lineage === filter);
  }, [data, filter]);

  const unlockedInFilter = useMemo(
    () => filtered.filter((e) => e.unlocked).length,
    [filtered]
  );

  return (
    <GameDialog
      title="BESTIARIO"
      subtitle={data ? `Descubiertas: ${data.unlockedCount} de ${data.totalCount}` : undefined}
      maxWidth={720}
      onClose={onClose}
    >
      {status === "loading" && (
        <p role="status" className="py-12 text-center text-sm font-bold">
          Cargando criaturas...
        </p>
      )}
      {status === "error" && (
        <LoadError
          message="No se pudo cargar el Bestiario. Revisa tu conexión."
          onRetry={() => void reload()}
        />
      )}
      {status === "ready" && data && (
        <>
          {/* Filtros por línea evolutiva */}
          <label className="flex items-center gap-2 mb-2.5 shrink-0 text-sm font-extrabold">
            Linaje
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as Filter)}
              className="min-h-11 min-w-0 flex-1 sm:flex-none sm:w-56 rounded-xl border-2 border-[#1f2438]/30 bg-white px-3 text-base font-bold"
            >
              <option value="all">Todos</option>
              {LINEAGE_ORDER.map((lineage) => (
                <option key={lineage} value={lineage}>
                  {LINEAGE_LABELS[lineage]}
                </option>
              ))}
            </select>
            <span className="ml-auto text-sm tabular-nums">
              {unlockedInFilter}/{filtered.length}
            </span>
          </label>

          {/* Ficha fija arriba: siempre visible al elegir una criatura */}
          <div
            aria-live="polite"
            className="lcd-screen shrink-0 rounded-2xl p-3 mb-3 min-h-[6.5rem] flex items-center gap-3"
          >
            {selected ? (
              <>
                <CreatureSprite
                  speciesId={selected.id}
                  size={64}
                  silhouette={!selected.unlocked}
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1 text-[#1d3322]">
                  <p className="font-pixel text-sm">
                    {selected.unlocked ? selected.name : "Criatura secreta"}
                    <span className="ml-2 font-sans text-xs font-extrabold opacity-75">
                      {LINEAGE_LABELS[selected.lineage]} · {STAGE_LABELS[selected.stage]}
                    </span>
                  </p>
                  <p className="text-sm font-bold mt-0.5">
                    {selected.unlocked ? selected.description : `Pista: ${selected.hint}`}
                  </p>
                  {selected.unlocked && (
                    <p className="text-xs font-extrabold mt-1">
                      {selected.timesObtained === 1
                        ? "Conseguida 1 vez"
                        : `Conseguida ${selected.timesObtained} veces`}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="w-full text-center text-sm font-bold text-[#1d3322]">
                Toca una criatura para ver su ficha o una pista.
              </p>
            )}
          </div>

          <div className="min-h-0 overflow-y-auto p-1 grid grid-cols-3 sm:grid-cols-4 gap-2">
            {filtered.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={selected?.id === entry.id}
                onClick={() => setSelected(entry)}
                className={`rounded-2xl p-2 border-2 flex flex-col items-center text-center transition-colors ${
                  entry.unlocked ? "bg-white" : "bg-black/5 hover:bg-black/10"
                } ${
                  selected?.id === entry.id
                    ? "border-[#1f2438]"
                    : entry.unlocked
                      ? "border-emerald-600"
                      : "border-transparent"
                }`}
              >
                <CreatureSprite speciesId={entry.id} size={56} silhouette={!entry.unlocked} />
                <span className="font-pixel text-xs mt-1 truncate max-w-full">
                  {entry.unlocked ? entry.name : "???"}
                </span>
                <span className="text-[11px] font-bold text-[#454c66]">
                  {STAGE_LABELS[entry.stage]}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </GameDialog>
  );
}
