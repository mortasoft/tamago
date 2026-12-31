"use client";

import { useEffect, useState } from "react";
import { STAGE_LABELS } from "@/lib/game/species";
import type { MemorialEntryDTO } from "@/lib/game/types";
import { CreatureSprite, IconSprite } from "./PixelSprite";

export function MemorialModal({ onClose }: { onClose: () => void }) {
  const [entries, setEntries] = useState<MemorialEntryDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/memorial")
      .then((res) => res.json())
      .then((data) => setEntries(data.entries ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[min(92vw,540px)] max-h-[82dvh] rounded-3xl bg-white border-4 border-[#1f2438] p-4 sm:p-6 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-pixel text-base text-[#1f2438]">MEMORIAL</h2>
            <p className="text-xs font-bold text-slate-600">
              Recuerdo de tus generaciones pasadas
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

        <div className="overflow-y-auto space-y-2.5 pr-1">
          {loading ? (
            <p className="py-10 text-center text-sm font-bold text-slate-500">
              Cargando memorial...
            </p>
          ) : entries.length === 0 ? (
            <div className="py-10 flex flex-col items-center text-center gap-2">
              <IconSprite name="heart" size={40} />
              <p className="text-sm font-bold text-slate-600">
                Aún no has perdido ninguna mascota. ¡Sigue cuidándola así de bien!
              </p>
            </div>
          ) : (
            entries.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-slate-50 border-2 border-slate-200 p-3 flex items-center gap-3"
              >
                <CreatureSprite speciesId={item.speciesId} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="font-pixel text-xs text-[#1f2438] truncate">
                    {item.name} · {item.speciesName}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600">
                    {STAGE_LABELS[item.stage]} · Nivel {item.level} · {item.daysLived} días
                  </p>
                  <p className="text-[11px] font-extrabold text-rose-600 mt-0.5">
                    Causa: {item.deathCause}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
