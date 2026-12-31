"use client";

import { STAGE_LABELS } from "@/lib/game/species";
import type { MemorialEntryDTO } from "@/lib/game/types";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";
import { CreatureSprite, IconSprite } from "./PixelSprite";

export function MemorialModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<{ entries: MemorialEntryDTO[] }>("/api/memorial");

  return (
    <GameDialog title="Memorial" subtitle="Las mascotas que te acompañaron" onClose={onClose}>
      {status === "loading" && (
        <p role="status" className="py-10 text-center text-sm font-bold">
          Cargando memorial...
        </p>
      )}
      {status === "error" && (
        <LoadError
          message="No se pudo cargar el Memorial. Revisa tu conexión."
          onRetry={() => void reload()}
        />
      )}
      {status === "ready" && data?.entries.length === 0 && (
        <div className="py-10 flex flex-col items-center text-center gap-2">
          <IconSprite name="heart" size={40} />
          <p className="text-sm font-bold">Aún no has perdido ninguna mascota.</p>
        </div>
      )}
      {status === "ready" && data && data.entries.length > 0 && (
        <ul className="space-y-2.5">
          {data.entries.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl bg-white border-2 border-black/10 p-3 flex items-center gap-3"
            >
              <CreatureSprite speciesId={item.speciesId} size={52} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm break-words">
                  {item.name} · {item.speciesName}
                </p>
                <p className="text-xs font-bold text-[#454c66]">
                  {STAGE_LABELS[item.stage]} · Nivel {item.level} ·{" "}
                  {item.daysLived === 1 ? "1 día" : `${item.daysLived} días`}
                </p>
                <p className="text-xs font-extrabold text-[#a30f34] mt-0.5">
                  Causa: {item.deathCause}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </GameDialog>
  );
}
