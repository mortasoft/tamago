"use client";

import { useEffect, useState } from "react";
import { STAGE_LABELS } from "@/lib/game/species";
import type { BestiaryEntryDTO } from "@/lib/game/types";
import { CreatureSprite } from "./PixelSprite";

export function BestiaryModal({ onClose }: { onClose: () => void }) {
  const [entries, setEntries] = useState<BestiaryEntryDTO[]>([]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(16);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BestiaryEntryDTO | null>(null);

  useEffect(() => {
    fetch("/api/bestiary")
      .then((res) => res.json())
      .then((data) => {
        setEntries(data.entries ?? []);
        setUnlockedCount(data.unlockedCount ?? 0);
        setTotalCount(data.totalCount ?? 16);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[min(92vw,680px)] max-h-[85dvh] rounded-3xl bg-white border-4 border-[#1f2438] p-4 sm:p-6 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-pixel text-base text-[#1f2438]">BESTIARIO</h2>
            <p className="text-xs font-bold text-slate-600">
              Descubiertas: {unlockedCount} / {totalCount}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-extrabold px-3 py-1.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800"
          >
            Cerrar
          </button>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm font-bold text-slate-500">
            Cargando criaturas...
          </p>
        ) : (
          <div className="overflow-y-auto pr-1 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelected(entry)}
                  className={`rounded-2xl p-2.5 border-2 flex flex-col items-center text-center transition ${
                    entry.unlocked
                      ? "bg-[#f4fff6] border-emerald-400 hover:scale-[1.02]"
                      : "bg-slate-100 border-slate-200 opacity-85 hover:opacity-100"
                  } ${selected?.id === entry.id ? "ring-2 ring-[#ff85b3]" : ""}`}
                >
                  <CreatureSprite
                    speciesId={entry.id}
                    size={56}
                    silhouette={!entry.unlocked}
                  />
                  <span className="font-pixel text-[9px] mt-1 text-[#1f2438]">
                    {entry.unlocked ? entry.name : "???"}
                  </span>
                  <span className="text-[9px] font-bold text-slate-500">
                    {STAGE_LABELS[entry.stage]}
                  </span>
                </button>
              ))}
            </div>

            {selected && (
              <div className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-3 flex items-center gap-3">
                <CreatureSprite
                  speciesId={selected.id}
                  size={64}
                  silhouette={!selected.unlocked}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-pixel text-xs text-[#1f2438]">
                      {selected.unlocked ? selected.name : "Criatura secreta"}
                    </p>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      {STAGE_LABELS[selected.stage]}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-700 mt-1">
                    {selected.unlocked ? selected.description : `Pista: ${selected.hint}`}
                  </p>
                  {selected.unlocked && (
                    <p className="text-[10px] font-extrabold text-emerald-700 mt-1">
                      Obtenida {selected.timesObtained}x
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
