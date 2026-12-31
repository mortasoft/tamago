"use client";

import { useState } from "react";
import type { MiniGameType, PetDTO } from "@/lib/game/types";
import { CLASSIC_GAMES, getGameInfo, ISLAND_GAME_GOALS, ISLAND_GAMES } from "@/lib/world/games/goals";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "../GameDialog";
import { IslandPortrait } from "../PixelSprite";
import { IslandGame } from "./IslandGame";

interface MiniGameModalProps {
  pet: PetDTO;
  island: IslandId;
  onComplete: (game: MiniGameType, won: boolean, score: number) => Promise<void>;
  onClose: () => void;
}

export function MiniGameModal({ pet, island, onComplete, onClose }: MiniGameModalProps) {
  const [selected, setSelected] = useState<MiniGameType | null>(null);
  const [saving, setSaving] = useState(false);
  const here = ISLAND_GAMES.find((g) => g.island === island);

  async function finish(game: MiniGameType, won: boolean, score: number) {
    setSaving(true);
    try {
      await onComplete(game, won, score);
    } finally {
      setSaving(false);
      onClose();
    }
  }
  const title = selected ? getGameInfo(selected).name : "Elige un juego";

  return (
    <GameDialog title={title} subtitle={selected ? undefined : "Ganar da más monedas"} onClose={onClose}>
      {saving ? (
        <p role="status" className="py-10 text-center text-sm font-bold">
          Guardando resultado...
        </p>
      ) : selected ? (
        <IslandGame
          id={selected}
          island={island}
          pet={pet}
          onFinish={(won, score) => void finish(selected, won, score)}
          onCancel={() => setSelected(null)}
        />
      ) : (
        <>
          {here && (
            <button type="button" onClick={() => setSelected(here.id)} className="game-feature" data-island={here.island}>
              <IslandPortrait id={here.island} className="w-32 shrink-0 -my-2" />
              <span className="min-w-0">
                <span className="block font-display text-lg leading-tight">{here.name}</span>
                <span className="block text-sm font-bold">
                  El juego de esta isla. Consigue {ISLAND_GAME_GOALS[here.id]} puntos.
                </span>
              </span>
            </button>
          )}
          <ul className="row-list mt-3">
            {CLASSIC_GAMES.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setSelected(c.id)} className="row-button">
                  <span className="font-display text-sm">{c.name}</span>
                  <span className="text-sm font-semibold">{c.how}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm font-semibold">
            Cada isla tiene su propio juego. Viaja para jugar en{" "}
            {ISLANDS.filter((i) => i.id !== island)
              .map((i) => i.name)
              .join(", ")}
            .
          </p>
        </>
      )}
    </GameDialog>
  );
}
