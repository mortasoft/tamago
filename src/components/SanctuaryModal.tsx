"use client";

import { getSpecies } from "@/lib/game/species";
import type { ResidentDTO } from "@/lib/game/types";
import { ISLANDS } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { CreatureSprite } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" });

export function SanctuaryModal({ residents, onClose }: { residents: ResidentDTO[]; onClose: () => void }) {
  return (
    <GameDialog title="Santuario" subtitle="Tus mascotas graduadas" maxWidth={620} onClose={onClose}>
      {residents.length === 0 ? (
        <p className="py-10 text-center text-sm font-bold">
          Aún no vive nadie aquí. Cuando una mascota adulta y tú os conozcáis bien, podrá graduarse desde su ficha.
        </p>
      ) : (
        ISLANDS.map((island) => {
          const here = residents.filter((r) => r.island === island.id);
          if (!here.length) return null;
          return (
            <section key={island.id}>
              <h3 className="section-title">{island.name}</h3>
              <ul className="row-list">
                {here.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 py-2">
                    <CreatureSprite speciesId={r.speciesId} palette={r.palette} hat="birrete" size={72} className="shrink-0" />
                    <div className="min-w-0">
                      <p className="font-display text-base break-words">{r.name}</p>
                      <p className="text-sm font-semibold">
                        {getSpecies(r.speciesId).name} · Nivel {r.level} · Generación {r.generation}
                      </p>
                      <p className="text-sm font-semibold">Graduada el {DATE.format(new Date(r.graduatedAt))}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
      {residents.length > 0 && (
        <p className="mt-4 text-sm font-semibold">Viaja a su isla para verlas pasear. En cada isla salen las tres últimas.</p>
      )}
    </GameDialog>
  );
}
