"use client";

import { useState } from "react";
import type { MiniGameType } from "@/lib/game/types";
import { CatchStarsGame } from "./CatchStarsGame";
import { GuessDirectionGame } from "./GuessDirectionGame";
import { RockPaperScissorsGame } from "./RockPaperScissorsGame";

interface MiniGameModalProps {
  speciesId: string;
  onComplete: (game: MiniGameType, won: boolean, score: number) => Promise<void>;
  onClose: () => void;
}

export function MiniGameModal({
  speciesId,
  onComplete,
  onClose,
}: MiniGameModalProps) {
  const [selected, setSelected] = useState<MiniGameType | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleFinish(game: MiniGameType, won: boolean, score: number) {
    setSaving(true);
    try {
      await onComplete(game, won, score);
    } finally {
      setSaving(false);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[min(92vw,540px)] rounded-3xl bg-[#fff8fc] border-4 border-[#1f2438] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-sm text-[#1f2438]">
            {selected ? "MINIJUEGO" : "ELIGE UN JUEGO"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800"
          >
            Cerrar
          </button>
        </div>

        <div className="lcd-screen rounded-2xl p-4">
          {saving ? (
            <p className="py-10 text-center font-pixel text-xs text-[#22422a]">
              GUARDANDO RESULTADO...
            </p>
          ) : selected === "direction" ? (
            <GuessDirectionGame
              speciesId={speciesId}
              onFinish={(won, score) => void handleFinish("direction", won, score)}
              onCancel={() => setSelected(null)}
            />
          ) : selected === "catch" ? (
            <CatchStarsGame
              speciesId={speciesId}
              onFinish={(won, score) => void handleFinish("catch", won, score)}
              onCancel={() => setSelected(null)}
            />
          ) : selected === "rps" ? (
            <RockPaperScissorsGame
              speciesId={speciesId}
              onFinish={(won, score) => void handleFinish("rps", won, score)}
              onCancel={() => setSelected(null)}
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setSelected("direction")}
                className="w-full text-left rounded-xl bg-white/85 hover:bg-white border-2 border-[#4b7548]/30 p-3 transition"
              >
                <p className="font-pixel text-xs text-[#1f3b26]">
                  1. Adivina la dirección
                </p>
                <p className="text-[11px] font-bold text-[#3f5945] mt-0.5">
                  5 rondas rápidas · Acerta 3 para ganar
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelected("catch")}
                className="w-full text-left rounded-xl bg-white/85 hover:bg-white border-2 border-[#4b7548]/30 p-3 transition"
              >
                <p className="font-pixel text-xs text-[#1f3b26]">
                  2. Atrapa estrellas
                </p>
                <p className="text-[11px] font-bold text-[#3f5945] mt-0.5">
                  Esquiva cacas y junta estrellas en 18s
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelected("rps")}
                className="w-full text-left rounded-xl bg-white/85 hover:bg-white border-2 border-[#4b7548]/30 p-3 transition"
              >
                <p className="font-pixel text-xs text-[#1f3b26]">
                  3. Piedra, Papel o Tijera
                </p>
                <p className="text-[11px] font-bold text-[#3f5945] mt-0.5">
                  Al mejor de 3 contra tu mascota
                </p>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
