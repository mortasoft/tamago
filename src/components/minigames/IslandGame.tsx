"use client";

import { useEffect, useRef, useState } from "react";
import { playSound, type SoundEffect } from "@/lib/audio";
import { vibrate } from "@/lib/haptics";
import type { IslandGameType, PetDTO } from "@/lib/game/types";
import { ISLAND_GAME_GOALS, ISLAND_GAMES } from "@/lib/world/games/goals";
import type { GameScene } from "@/lib/world/games/scene";

interface Props {
  id: IslandGameType;
  pet: PetDTO;
  onFinish: (won: boolean, score: number) => void;
  onCancel: () => void;
}

const HIT: Record<IslandGameType, SoundEffect> = { fruta: "fruit", pesca: "splash", setas: "bonk", trineo: "gate", luna: "star" };

/** Juego 3D de una isla: explicación, partida y resultado sobre el mismo lienzo. */
export function IslandGame({ id, pet, onFinish, onCancel }: Props) {
  const info = ISLAND_GAMES.find((g) => g.id === id)!;
  const goal = ISLAND_GAME_GOALS[id];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GameScene | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "playing" | "over" | "flat">("loading");
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(0);
  const [bite, setBite] = useState(false);
  const combo = useRef(0);
  const lastSecond = useRef(0);
  // La mascota no cambia a mitad de partida aunque el servidor la actualice.
  const player = useRef(pet);

  useEffect(() => {
    let alive = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/games/scene")
      .then(({ GameScene: Scene }) => {
        if (!alive || !canvasRef.current) return;
        sceneRef.current = new Scene(canvasRef.current, id, player.current, calm, {
          onTick: (points, seconds) => {
            setScore(points);
            const whole = Math.ceil(seconds);
            setLeft(whole);
            // Los últimos segundos se oyen.
            if (whole !== lastSecond.current && whole > 0 && whole <= 5) playSound("tick", { rate: whole === 1 ? 1.5 : 1 });
            lastSecond.current = whole;
          },
          onEvent: (kind) => {
            if (kind === "bite") {
              setBite(true);
              window.setTimeout(() => setBite(false), 900);
            }
            if (kind === "jump") return playSound("jump", { rate: 1.3 });
            combo.current = kind === "good" ? Math.min(12, combo.current + 1) : kind === "bad" ? 0 : combo.current;
            // Cada acierto seguido suena más agudo.
            playSound(kind === "bad" ? "bad" : kind === "bite" ? "hook" : HIT[id], { rate: 2 ** ((combo.current - 1) / 12) });
            vibrate(kind === "bad" ? 40 : 12);
          },
          onDone: (points) => {
            setScore(points);
            setPhase("over");
            playSound("whistle");
          },
        });
        setLeft(sceneRef.current.game.length);
        setPhase("ready");
      })
      .catch(() => alive && setPhase("flat"));
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [id]);

  useEffect(() => {
    if (phase !== "playing") return;
    function onKey(e: KeyboardEvent) {
      const scene = sceneRef.current;
      if (!scene || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) return;
      const dir = e.key === "ArrowLeft" || e.key === "a" ? -1 : e.key === "ArrowRight" || e.key === "d" ? 1 : 0;
      const digit = Number(e.key);
      if (dir && (id === "fruta" || id === "trineo")) scene.input({ kind: "step", dir });
      else if ((e.key === " " || e.key === "ArrowUp") && !e.repeat) scene.input({ kind: "tap" });
      else if (id === "setas" && digit >= 1 && digit <= 5) scene.input({ kind: "hole", index: digit - 1 });
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, id]);

  const won = score >= goal;

  return (
    <div className="island-game">
      <div className="flex items-center justify-between font-display text-sm tabular-nums">
        <span>
          {score} de {goal}
        </span>
        <span>{left} s</span>
      </div>
      <div className="island-game-view" data-island={info.island}>
        <canvas
          ref={canvasRef}
          tabIndex={-1}
          aria-label={`${info.name}. ${info.how}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            sceneRef.current?.press(e.clientX, e.clientY, true);
          }}
          onPointerMove={(e) => {
            if (e.buttons || e.pointerType === "mouse") sceneRef.current?.press(e.clientX, e.clientY, false);
          }}
        />
        {bite && phase === "playing" && <p className="game-callout font-display">¡Ahora!</p>}
        {phase !== "playing" && (
          <div className="game-cover">
            {phase === "loading" && <p role="status">Preparando la isla...</p>}
            {phase === "flat" && (
              <p role="alert">Este juego necesita gráficos 3D y tu navegador no los tiene activos.</p>
            )}
            {phase === "ready" && (
              <>
                <p>{info.how}</p>
                <p className="game-keys">Teclado: {info.keys.toLowerCase()}</p>
                <button
                  type="button"
                  className="cta cta-float"
                  onClick={() => {
                    combo.current = 0;
                    playSound("go");
                    sceneRef.current?.start();
                    setPhase("playing");
                    canvasRef.current?.focus();
                  }}
                >
                  Empezar
                </button>
              </>
            )}
            {phase === "over" && (
              <div role="status" className="contents">
                <p className="font-display text-xl">{won ? "¡Conseguido!" : "Casi"}</p>
                <p>
                  {score} {score === 1 ? "punto" : "puntos"}
                  {won ? "." : `. La próxima vez, a por ${goal}.`}
                </p>
                <button type="button" className="cta cta-float" onClick={() => onFinish(won, Math.min(50, score))}>
                  Recoger premio
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {phase !== "over" && (
        <button type="button" onClick={onCancel} className="quiet-button self-center">
          Salir
        </button>
      )}
    </div>
  );
}
