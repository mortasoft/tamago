"use client";

import { useState } from "react";
import { CreatureSprite } from "../PixelSprite";

interface Props {
  speciesId: string;
  onFinish: (won: boolean, score: number) => void;
  onCancel: () => void;
}

type Move = "piedra" | "papel" | "tijera";

const LABELS: Record<Move, string> = {
  piedra: "✊",
  papel: "✋",
  tijera: "✌️",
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
      <div className="flex items-center justify-between w-full font-pixel text-[10px] text-[#22422a]">
        <span>TÚ {playerScore}</span>
        <span>MASCOTA {petScore}</span>
      </div>

      <CreatureSprite speciesId={speciesId} size={82} />

      <div className="h-8 flex items-center justify-center gap-3 text-2xl">
        {lastPair ? (
          <>
            <span>{LABELS[lastPair[0]]}</span>
            <span className="font-pixel text-xs text-[#2a4230]">VS</span>
            <span>{LABELS[lastPair[1]]}</span>
          </>
        ) : (
          <span className="text-xs font-extrabold text-[#2a4230]">{message}</span>
        )}
      </div>

      <p className="text-[11px] font-bold text-[#2f4f36]">{message}</p>

      <div className="grid grid-cols-3 gap-2 w-full">
        {(["piedra", "papel", "tijera"] as Move[]).map((m) => (
          <button
            key={m}
            type="button"
            disabled={busy}
            onClick={() => play(m)}
            className="rounded-xl bg-white/90 hover:bg-white border-2 border-[#4b7548]/35 py-2.5 flex flex-col items-center gap-0.5 disabled:opacity-50"
          >
            <span className="text-xl leading-none">{LABELS[m]}</span>
            <span className="text-[9px] font-extrabold uppercase text-[#2a4230]">
              {m}
            </span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="text-[11px] font-bold text-[#3f5945] underline"
      >
        Salir
      </button>
    </div>
  );
}
