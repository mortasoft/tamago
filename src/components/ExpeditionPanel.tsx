"use client";

import { ArrowLeft, Compass } from "lucide-react";
import { useState } from "react";
import type { Haul } from "@/lib/expedition-service";
import { DESTINATIONS, formatWait, TRAVEL_STYLE, tripMinutes } from "@/lib/game/expeditions";
import { ITEMS_BY_ID } from "@/lib/game/items";
import type { ResidentDTO } from "@/lib/game/types";
import type { IslandId } from "@/lib/world/island-list";
import { CreatureSprite, IslandPortrait, ItemSprite } from "./PixelSprite";

/** Elegir adónde va una graduada. */
export function TripPicker({ who, busy, onGo, onBack }: { who: ResidentDTO; busy: boolean; onGo: (island: IslandId) => void; onBack: () => void }) {
  const [island, setIsland] = useState<IslandId>(DESTINATIONS[0].island);
  const place = DESTINATIONS.find((d) => d.island === island)!;
  return (
    <div className="sanctuary-plaque trip-plaque">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack} className="sanctuary-nav-btn" aria-label="Volver a la ficha">
          <ArrowLeft className="w-4 h-4" aria-hidden />
        </button>
        <h2 className="font-display text-lg leading-tight min-w-0 truncate">¿Adónde va {who.name}?</h2>
      </div>
      <ul className="trip-list">
        {DESTINATIONS.map((d) => (
          <li key={d.island}>
            <button type="button" aria-pressed={d.island === island} onClick={() => setIsland(d.island)} className="island-choice trip-choice" data-island={d.island}>
              <IslandPortrait id={d.island} className="w-full aspect-square -my-2" />
              <span className="font-display text-sm">{d.label.replace(/^(la|el) /, "")}</span>
              <span className="text-xs font-bold">{formatWait(tripMinutes(d.island, who.trait) * 60_000)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm font-semibold flex items-center gap-2">
        <ItemSprite id={place.material} size={32} className="shrink-0" />
        <span>
          Traerá {ITEMS_BY_ID[place.material].name.toLowerCase()}
          {who.island === island ? ", y alguna más porque conoce la isla" : ""}. {TRAVEL_STYLE[who.trait]}
        </span>
      </p>
      <button type="button" disabled={busy} onClick={() => onGo(island)} className="sanctuary-btn sanctuary-btn-celebrate">
        <Compass className="w-4 h-4 shrink-0" aria-hidden />
        <span>{busy ? "Preparando la mochila..." : "¡Buen viaje!"}</span>
      </button>
    </div>
  );
}

/** Lo que ha traído. */
export function HaulPanel({ who, message, haul, onDone }: { who: ResidentDTO; message: string; haul: Haul; onDone: () => void }) {
  return (
    <div className="sanctuary-plaque trip-plaque" role="status">
      <h2 className="font-display text-lg leading-tight">{message}</h2>
      <ul className="haul">
        {haul.items.map((i) => (
          <li key={i.id}>
            <ItemSprite id={i.id} size={64} />
            <span>
              {ITEMS_BY_ID[i.id].name} ×{i.qty}
            </span>
          </li>
        ))}
        {haul.postcard && who.trip && (
          <li>
            <IslandPortrait id={who.trip.island} className="w-16 h-16" />
            <span>Una postal</span>
          </li>
        )}
        {haul.egg && (
          <li>
            <CreatureSprite speciesId="egg" size={64} />
            <span>¡Un huevo!</span>
          </li>
        )}
      </ul>
      <button type="button" onClick={onDone} className="sanctuary-btn sanctuary-btn-celebrate">
        Guardar en la mochila
      </button>
    </div>
  );
}
