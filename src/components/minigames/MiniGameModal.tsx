"use client";

import { useState } from "react";
import type { IslandGameType, MiniGameType, PetDTO } from "@/lib/game/types";
import { ISLAND_GAME_GOALS, ISLAND_GAMES } from "@/lib/world/games/goals";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "../GameDialog";
import { IslandPortrait } from "../PixelSprite";
import { CatchStarsGame } from "./CatchStarsGame";
import { GuessDirectionGame } from "./GuessDirectionGame";
import { IslandGame } from "./IslandGame";
import { RockPaperScissorsGame } from "./RockPaperScissorsGame";

const CLASSICS: Array<{ id: MiniGameType; name: string; how: string }> = [
  { id: "direction", name: "Adivina la dirección", how: "5 rondas rápidas. Acierta 3 para ganar." },
  { id: "catch", name: "Atrapa estrellas", how: "Esquiva cacas y junta estrellas en 18 s." },
  { id: "rps", name: "Piedra, Papel o Tijera", how: "Al mejor de 3 contra tu mascota." },
];

interface MiniGameModalProps {
  pet: PetDTO;
  island: IslandId;
  soundEnabled: boolean;
  onComplete: (game: MiniGameType, won: boolean, score: number) => Promise<void>;
  onClose: () => void;
}

export function MiniGameModal({ pet, island, soundEnabled, onComplete, onClose }: MiniGameModalProps) {
  const [selected, setSelected] = useState<MiniGameType | null>(null);
  const [saving, setSaving] = useState(false);
  const islandGame = ISLAND_GAMES.find((g) => g.id === selected);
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
  const classic = (id: MiniGameType) => ({
    speciesId: pet.speciesId,
    onFinish: (won: boolean, score: number) => void finish(id, won, score),
    onCancel: () => setSelected(null),
  });
  const title = islandGame?.name ?? CLASSICS.find((c) => c.id === selected)?.name ?? "Elige un juego";

  return (
    <GameDialog title={title} subtitle={selected ? undefined : "Ganar da más monedas"} onClose={onClose}>
      {saving ? (
        <p role="status" className="py-10 text-center text-sm font-bold">
          Guardando resultado...
        </p>
      ) : islandGame ? (
        <IslandGame
          id={islandGame.id as IslandGameType}
          pet={pet}
          soundEnabled={soundEnabled}
          onFinish={(won, score) => void finish(islandGame.id, won, score)}
          onCancel={() => setSelected(null)}
        />
      ) : selected ? (
        <div className="panel rounded-2xl p-4 short:p-3">
          {selected === "direction" && <GuessDirectionGame {...classic("direction")} />}
          {selected === "catch" && <CatchStarsGame {...classic("catch")} />}
          {selected === "rps" && <RockPaperScissorsGame {...classic("rps")} />}
        </div>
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
            {CLASSICS.map((c) => (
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
