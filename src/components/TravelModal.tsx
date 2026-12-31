"use client";

import { getWeather, WEATHER_LABELS } from "@/lib/game/calendar";
import type { ResidentDTO } from "@/lib/game/types";
import { ISLAND_GAMES } from "@/lib/world/games/goals";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { IslandPortrait } from "./PixelSprite";

export function TravelModal({
  current,
  day,
  favorite,
  residents,
  onTravel,
  onClose,
}: {
  current: IslandId;
  day: string;
  /** Isla preferida, si ya se ha descubierto. */
  favorite: IslandId | null;
  residents: ResidentDTO[];
  onTravel: (id: IslandId) => void;
  onClose: () => void;
}) {
  return (
    <GameDialog title="Viajar" subtitle="El tiempo cambia cada día" maxWidth={620} onClose={onClose}>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {ISLANDS.map((island) => {
          const friends = residents.filter((r) => r.island === island.id).length;
          return (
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
              <span className="text-xs font-bold px-2 text-center">
                {WEATHER_LABELS[getWeather(day, island.id)]} · {ISLAND_GAMES.find((g) => g.island === island.id)?.name}
              </span>
              {(island.id === favorite || friends > 0) && (
                <span className="text-xs font-extrabold px-2 text-center">
                  {[island.id === favorite && "Su preferida", friends > 0 && (friends === 1 ? "1 graduada" : `${friends} graduadas`)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </button>
          );
        })}
        <button type="button" aria-pressed={current === "casa"} onClick={() => onTravel("casa")} className="island-choice" data-island="casa">
          <IslandPortrait id="casa" className="w-full aspect-square -my-3" />
          <span className="font-display text-sm">Casa</span>
          <span className="text-xs font-bold px-2 text-center">Decórala a tu gusto</span>
        </button>
      </div>
    </GameDialog>
  );
}
