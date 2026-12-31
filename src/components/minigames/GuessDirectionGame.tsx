"use client";

import { useState } from "react";
import { CreatureSprite } from "../PixelSprite";

interface Props {
  speciesId: string;
  onFinish: (won: boolean, score: number) => void;
  onCancel: () => void;
}

export function GuessDirectionGame({ speciesId, onFinish, onCancel }: Props) {
  const [round, setRound] = useState(1);
  const [hits, setHits] = useState(0);
  const [lastResult, setLastResult] = useState<"hit" | "miss" | null>(null);
  const [lookDir, setLookDir] = useState<"left" | "right" | null>(null);
  const [busy, setBusy] = useState(false);

  const TOTAL_ROUNDS = 5;

  function guess(choice: "left" | "right") {
    if (busy) return;
    setBusy(true);
    const actual: "left" | "right" = Math.random() < 0.5 ? "left" : "right";
    const correct = choice === actual;
    const nextHits = hits + (correct ? 1 : 0);
    setLookDir(actual);
    setLastResult(correct ? "hit" : "miss");
    setHits(nextHits);

    window.setTimeout(() => {
      if (round >= TOTAL_ROUNDS) {
        onFinish(nextHits >= 3, nextHits * 2);
      } else {
        setRound((r) => r + 1);
        setLookDir(null);
        setLastResult(null);
        setBusy(false);
      }
    }, 650);
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="flex items-center justify-between w-full font-pixel text-[10px] text-[#22422a]">
        <span>RONDA {round}/{TOTAL_ROUNDS}</span>
        <span>ACIERTOS {hits}</span>
      </div>

      <p className="text-xs font-extrabold text-[#2a4230]">
        ¿Hacia dónde mirará?
      </p>

      <div
        className={`transition-transform duration-200 ${
          lookDir === "left"
            ? "-translate-x-5 -scale-x-100"
            : lookDir === "right"
              ? "translate-x-5"
              : ""
        }`}
      >
        <CreatureSprite speciesId={speciesId} size={96} />
      </div>

      <div className="h-5 font-pixel text-[11px]">
        {lastResult === "hit" && <span className="text-emerald-700">¡ACERTASTE!</span>}
        {lastResult === "miss" && <span className="text-rose-600">¡FALLASTE!</span>}
      </div>

      <div className="grid grid-cols-2 gap-3 w-full">
        <button
          type="button"
          disabled={busy}
          onClick={() => guess("left")}
          className="rounded-xl bg-[#4dabf7] text-white font-pixel text-xs py-3 shadow-[0_4px_0_#1c7ed6] active:translate-y-[2px] active:shadow-[0_2px_0_#1c7ed6] transition disabled:opacity-50"
        >
          ← IZQ
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => guess("right")}
          className="rounded-xl bg-[#ff85b3] text-white font-pixel text-xs py-3 shadow-[0_4px_0_#c23b6e] active:translate-y-[2px] active:shadow-[0_2px_0_#c23b6e] transition disabled:opacity-50"
        >
          DER →
        </button>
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
