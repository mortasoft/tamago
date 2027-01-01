"use client";

import { Gift, Swords, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createTrickSequence,
  resolveDuelMode,
  type DailyChallenger,
} from "@/lib/game/challenger";
import { getSpecies } from "@/lib/game/species";
import { TRICKS, type TrickId } from "@/lib/game/tricks";
import type { PetDTO, ProgressDTO } from "@/lib/game/types";
import type { DuelScene } from "@/lib/world/duel-scene";
import type { IslandId } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { IslandGame } from "./minigames/IslandGame";
import { CreatureSprite } from "./PixelSprite";

interface ChallengerDuelModalProps {
  pet: PetDTO;
  island: IslandId;
  challenger: DailyChallenger & { doneToday: boolean };
  knownTricks: TrickId[];
  onResolved: (data: {
    pet?: PetDTO | null;
    progress?: ProgressDTO;
    message?: string;
  }) => void;
  onClose: () => void;
}

const TOTAL_ROUNDS = 3;

export function ChallengerDuelModal({
  pet,
  island,
  challenger,
  knownTricks,
  onResolved,
  onClose,
}: ChallengerDuelModalProps) {
  const mode = useMemo(
    () => resolveDuelMode(challenger, knownTricks.length),
    [challenger, knownTricks.length]
  );

  const [step, setStep] = useState<"intro" | "playing" | "saving" | "result">("intro");
  const [resultText, setResultText] = useState<string>("");
  const [won, setWon] = useState(false);

  // Estado para el duelo 3D de trucos (Simón dice)
  const [round, setRound] = useState(0);
  const [wins, setWins] = useState(0);
  const [showingSeq, setShowingSeq] = useState(false);
  const [activeTrick, setActiveTrick] = useState<TrickId | null>(null);
  const [playerInput, setPlayerInput] = useState<TrickId[]>([]);
  const [roundMsg, setRoundMsg] = useState("Observa el truco de tu rival...");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const duelRef = useRef<DuelScene | null>(null);
  const seqTimers = useRef<number[]>([]);

  const rivalSpecies = getSpecies(challenger.speciesId);

  const sequence = useMemo(
    () => createTrickSequence(challenger.day, round, knownTricks),
    [challenger.day, round, knownTricks]
  );

  const clearTimers = () => {
    seqTimers.current.forEach((id) => window.clearTimeout(id));
    seqTimers.current = [];
  };

  useEffect(() => {
    if (step !== "playing" || mode !== "tricks" || !canvasRef.current) return;
    let alive = true;
    void import("@/lib/world/duel-scene").then(({ DuelScene: Engine }) => {
      if (!alive || !canvasRef.current) return;
      duelRef.current = new Engine(canvasRef.current, {
        island,
        playerSpeciesId: pet.speciesId,
        playerPalette: pet.palette,
        playerHat: pet.hat,
        rivalSpeciesId: challenger.speciesId,
        rivalPalette: challenger.palette,
        rivalHat: challenger.hat,
      });
    });
    return () => {
      alive = false;
      clearTimers();
      duelRef.current?.dispose();
      duelRef.current = null;
    };
  }, [step, mode, island, pet.speciesId, pet.palette, pet.hat, challenger.speciesId, challenger.palette, challenger.hat]);

  // Reproducir la secuencia del rival al iniciar cada ronda
  useEffect(() => {
    if (step !== "playing" || mode !== "tricks") return;
    clearTimers();
    setShowingSeq(true);
    setPlayerInput([]);
    setRoundMsg(`Ronda ${round + 1}/${TOTAL_ROUNDS} · ¡Observa!`);

    sequence.forEach((trick, idx) => {
      const start = window.setTimeout(() => {
        setActiveTrick(trick);
        duelRef.current?.perform("rival", trick);
      }, 500 + idx * 950);
      const end = window.setTimeout(() => {
        setActiveTrick(null);
      }, 1150 + idx * 950);
      seqTimers.current.push(start, end);
    });

    const done = window.setTimeout(() => {
      setShowingSeq(false);
      setActiveTrick(null);
      setRoundMsg(`Tu turno: repite ${sequence.length} truco(s)`);
    }, 650 + sequence.length * 950);
    seqTimers.current.push(done);

    return clearTimers;
  }, [step, mode, round, sequence]);

  async function submitDuel(didWin: boolean, styleBonus: boolean) {
    setWon(didWin);
    setStep("saving");
    try {
      const res = await fetch("/api/challenger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ won: didWin, styleBonus }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setResultText(data.error ?? "No se pudo guardar el resultado.");
      } else {
        setResultText(data.message);
        onResolved(data);
      }
    } catch {
      setResultText("Error de conexión al abrir el cofre.");
    } finally {
      setStep("result");
    }
  }

  function handleTrickTap(trick: TrickId) {
    if (showingSeq) return;
    duelRef.current?.perform("player", trick);
    const nextIdx = playerInput.length;
    const expected = sequence[nextIdx];
    const nextInput = [...playerInput, trick];
    setPlayerInput(nextInput);

    if (trick !== expected) {
      duelRef.current?.celebrate("rival");
      setRoundMsg(`¡Uy! Era "${TRICKS.find((t) => t.id === expected)?.name}"`);
      const nextRound = round + 1;
      if (nextRound >= TOTAL_ROUNDS) {
        const finalWin = wins >= 2;
        window.setTimeout(() => void submitDuel(finalWin, false), 900);
      } else {
        window.setTimeout(() => setRound(nextRound), 950);
      }
      return;
    }

    if (nextInput.length === sequence.length) {
      const nextWins = wins + 1;
      setWins(nextWins);
      duelRef.current?.celebrate("player");
      setRoundMsg("¡Ronda perfecta!");
      const nextRound = round + 1;
      if (nextRound >= TOTAL_ROUNDS) {
        const styleBonus = nextWins === TOTAL_ROUNDS && knownTricks.length >= 2;
        window.setTimeout(() => void submitDuel(nextWins >= 2, styleBonus), 900);
      } else {
        window.setTimeout(() => setRound(nextRound), 950);
      }
    }
  }

  return (
    <GameDialog
      title={`Duelo vs ${challenger.name}`}
      subtitle={
        mode === "tricks"
          ? "Competencia de trucos (al mejor de 3)"
          : "Piedra, Papel o Tijera por el cofre"
      }
      onClose={onClose}
    >
      {step === "intro" && (
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-6 py-2">
            <div className="text-center">
              <CreatureSprite speciesId={pet.speciesId} palette={pet.palette} hat={pet.hat} size={76} />
              <p className="font-display text-sm mt-1">{pet.name}</p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-display">
              <Swords className="w-5 h-5" aria-hidden />
            </span>
            <div className="text-center">
              <CreatureSprite
                speciesId={challenger.speciesId}
                palette={challenger.palette}
                hat={challenger.hat}
                size={76}
              />
              <p className="font-display text-sm mt-1">{challenger.name}</p>
              <p className="text-[11px] font-bold opacity-70">{rivalSpecies.name}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-amber-50 p-3 text-center border border-amber-200">
            <p className="text-xs font-extrabold uppercase tracking-wide text-amber-700 inline-flex items-center gap-1.5">
              <Gift className="w-4 h-4" aria-hidden />
              Premio del cofre
            </p>
            <p className="text-sm font-bold text-amber-950 mt-1">
              +{challenger.rewardCoins} monedas · +{challenger.winXp} XP · +{challenger.winBond} vínculo
            </p>
            <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
              1 intento por día · si pierdes igual te llevas +{challenger.loseCoins} monedas y +{challenger.loseXp} XP
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer flex-1"
              onClick={onClose}
            >
              Ahora no
            </button>
            <button type="button" className="cta flex-1" onClick={() => setStep("playing")}>
              ¡Aceptar duelo!
            </button>
          </div>
        </div>
      )}

      {step === "playing" && mode === "rps" && (
        <IslandGame
          id="rps"
          island={island}
          pet={pet}
          onFinish={(didWin) => void submitDuel(didWin, false)}
          onCancel={onClose}
        />
      )}

      {step === "playing" && mode === "tricks" && (
        <div className="space-y-3">
          <div className="duel-stage">
            <canvas ref={canvasRef} className="w-full h-full block" />
            <div className="duel-stage-hud">
              <span>Ronda {round + 1}/{TOTAL_ROUNDS}</span>
              <span>Victorias: {wins}</span>
            </div>
          </div>

          <p role="status" className="text-center text-sm font-extrabold text-slate-800">
            {roundMsg}
          </p>

          <div className="grid grid-cols-3 gap-2">
            {TRICKS.map((t) => {
              const allowed = knownTricks.includes(t.id);
              const lit = activeTrick === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={showingSeq || !allowed}
                  onClick={() => handleTrickTap(t.id)}
                  className={`duel-trick-btn ${lit ? "is-lit" : ""}`}
                >
                  <span className="font-display text-sm">{t.name}</span>
                  {!allowed && <span className="block text-[10px] opacity-65">No aprendido</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === "saving" && (
        <p role="status" className="py-10 text-center text-sm font-bold">
          Abriendo el cofre...
        </p>
      )}

      {step === "result" && (
        <div className="space-y-4 text-center py-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mx-auto">
            <Trophy className="w-8 h-8" aria-hidden />
          </div>
          <h3 className="font-display text-xl">
            {won ? "¡Ganaste el cofre!" : "¡Buen duelo!"}
          </h3>
          <p className="text-sm font-bold opacity-85">{resultText}</p>
          <button type="button" className="cta w-full" onClick={onClose}>
            Continuar
          </button>
        </div>
      )}
    </GameDialog>
  );
}
