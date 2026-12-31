"use client";

import { useState } from "react";
import { playSound } from "@/lib/audio";
import { CreatureSprite, IconSprite } from "../PixelSprite";

interface Props {
  speciesId: string;
  onFinish: (won: boolean, score: number) => void;
  onCancel: () => void;
}

type Move = "piedra" | "papel" | "tijera";

const ICONS: Record<Move, string> = {
  piedra: "rock",
  papel: "paper",
  tijera: "scissors",
};

function winner(player: Move, pet: Move): "win" | "lose" | "draw" {
  if (player === pet) return "draw";
  if (
    (player === "piedra" && pet === "tijera") ||
    (player === "papel" && pet === "piedra") ||
    (player === "tijera" && pet === "papel")
  ) {
    return "win";
  }
  return "lose";
}

export function RockPaperScissorsGame({ speciesId, onFinish, onCancel }: Props) {
  const [playerScore, setPlayerScore] = useState(0);
  const [petScore, setPetScore] = useState(0);
  const [message, setMessage] = useState("Elige tu jugada (primero a 2)");
  const [lastPair, setLastPair] = useState<[Move, Move] | null>(null);
  const [busy, setBusy] = useState(false);

  function play(playerMove: Move) {
    if (busy) return;
    setBusy(true);
    const choices: Move[] = ["piedra", "papel", "tijera"];
    const petMove = choices[Math.floor(Math.random() * 3)];
    const res = winner(playerMove, petMove);
    setLastPair([playerMove, petMove]);

    const nextPlayer = playerScore + (res === "win" ? 1 : 0);
    const nextPet = petScore + (res === "lose" ? 1 : 0);
    setPlayerScore(nextPlayer);
    setPetScore(nextPet);
    playSound("drum");
    window.setTimeout(() => playSound(res === "win" ? "good" : res === "lose" ? "bad" : "alert"), 260);
    setMessage(
      res === "win"
        ? "¡Punto para ti!"
        : res === "lose"
          ? "¡Punto para tu mascota!"
          : "¡Empate!"
    );

    window.setTimeout(() => {
      if (nextPlayer >= 2 || nextPet >= 2) {
        onFinish(nextPlayer > nextPet, nextPlayer * 3);
      } else {
        setBusy(false);
      }
    }, 700);
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="flex items-center justify-between w-full font-display text-xs text-[#1f2438]">
        <span>Tú {playerScore}</span>
        <span>Mascota {petScore}</span>
      </div>

      <CreatureSprite speciesId={speciesId} size={110} />

      <div className="h-14 flex items-center justify-center gap-3 text-2xl">
        {lastPair ? (
          <>
            <IconSprite name={ICONS[lastPair[0]]} size={56} label={lastPair[0]} />
            <span className="font-display text-xs text-[#1f2438]">contra</span>
            <IconSprite name={ICONS[lastPair[1]]} size={56} label={lastPair[1]} />
          </>
        ) : null}
      </div>

      <p className="text-sm font-bold text-[#1f2438]">{message}</p>

      <div className="grid grid-cols-3 gap-2 w-full">
        {(["piedra", "papel", "tijera"] as Move[]).map((m) => (
          <button
            key={m}
            type="button"
            disabled={busy}
            onClick={() => play(m)}
            className="rounded-xl bg-white/90 hover:bg-white border-2 border-[#1f2438]/15 py-2.5 flex flex-col items-center gap-0.5 disabled:opacity-50"
          >
            <IconSprite name={ICONS[m]} size={52} />
            <span className="text-xs font-extrabold capitalize text-[#1f2438]">
              {m}
            </span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="min-h-11 px-4 text-sm font-bold text-[#1f2438] underline"
      >
        Salir
      </button>
    </div>
  );
}
