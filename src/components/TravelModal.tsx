"use client";

import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { IslandPortrait } from "./PixelSprite";

export function TravelModal({
  current,
  onTravel,
  onClose,
}: {
  current: IslandId;
  onTravel: (id: IslandId) => void;
  onClose: () => void;
}) {
  return (
    <GameDialog title="Viajar" subtitle="Elige dónde vive tu mascota" maxWidth={620} onClose={onClose}>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {ISLANDS.map((island) => (
          <button
            key={island.id}
            type="button"
            aria-pressed={island.id === current}
            onClick={() => onTravel(island.id)}
            className="island-choice"
            data-island={island.id}
          >
            <IslandPortrait id={island.id} className="w-full aspect-square -my-3" />
            <span className="font-display text-sm">{island.name}</span>
          </button>
        ))}
      </div>
    </GameDialog>
  );
}
