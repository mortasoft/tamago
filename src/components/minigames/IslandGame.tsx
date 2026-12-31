"use client";

import { useEffect, useRef, useState } from "react";
import { playSound, type SoundEffect } from "@/lib/audio";
import { vibrate } from "@/lib/haptics";
import type { MiniGameType, PetDTO } from "@/lib/game/types";
import type { IslandId } from "@/lib/world/island-list";
import { GAME_GOALS, getGameInfo } from "@/lib/world/games/goals";
import type { GameScene } from "@/lib/world/games/scene";

interface Props {
  id: MiniGameType;
  island: IslandId;
  pet: PetDTO;
  onFinish: (won: boolean, score: number) => void;
  onCancel: () => void;
}

const HIT: Record<MiniGameType, SoundEffect> = {
  fruta: "fruit",
  pesca: "splash",
  setas: "bonk",
  trineo: "gate",
  luna: "star",
  catch: "star",
  direction: "gate",
  rps: "bonk",
};

const TIMED = new Set<MiniGameType>(["fruta", "pesca", "setas", "trineo", "luna", "catch"]);
const RPS_LABELS = ["Piedra", "Papel", "Tijera"] as const;

/** Juego 3D (de isla o clásico): explicación, partida y resultado sobre el mismo lienzo. */
export function IslandGame({ id, island, pet, onFinish, onCancel }: Props) {
  const info = getGameInfo(id);
  const goal = GAME_GOALS[id];
  const themeIsland = info.island ?? island;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GameScene | null>(null);
  const [phase, setPhase] = useState<"loading" | "ready" | "playing" | "over" | "flat">("loading");
  const [score, setScore] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [bite, setBite] = useState(false);
  const combo = useRef(0);
  const lastSecond = useRef(0);
  // La mascota no cambia a mitad de partida aunque el servidor la actualice.
  const player = useRef(pet);
  const activeIsland = useRef(island);

  useEffect(() => {
    let alive = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/games/scene")
      .then(({ GameScene: Scene }) => {
        if (!alive || !canvasRef.current) return;
        sceneRef.current = new Scene(canvasRef.current, id, activeIsland.current, player.current, calm, {
          onTick: (points, seconds, text, roundBanner) => {
            setScore(points);
            setStatusText(text);
            setBanner(roundBanner);
            if (TIMED.has(id)) {
              const whole = Math.ceil(seconds);
              // Los últimos segundos se oyen.
              if (whole !== lastSecond.current && whole > 0 && whole <= 5) playSound("tick", { rate: whole === 1 ? 1.5 : 1 });
              lastSecond.current = whole;
            }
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
            setBanner(null);
            setPhase("over");
            playSound("whistle");
          },
        });
        setStatusText(sceneRef.current.game.statusText);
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
      if (dir && (id === "fruta" || id === "trineo" || id === "catch" || id === "direction")) scene.input({ kind: "step", dir });
      else if ((e.key === " " || e.key === "ArrowUp") && !e.repeat && (id === "pesca" || id === "luna")) scene.input({ kind: "tap" });
      else if (id === "setas" && digit >= 1 && digit <= 5) scene.input({ kind: "hole", index: digit - 1 });
      else if (id === "rps" && digit >= 1 && digit <= 3) scene.input({ kind: "choice", index: (digit - 1) as 0 | 1 | 2 });
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, id]);

  const won = score >= goal;
  const callout = bite ? "¡Ahora!" : banner;

  return (
    <div className="island-game">
      <div className="flex items-center justify-between font-display text-sm tabular-nums">
        <span>
          {score} de {goal}
        </span>
        <span>{statusText}</span>
      </div>
      <div className="island-game-view" data-island={themeIsland}>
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
        {callout && phase === "playing" && <p className="game-callout font-display">{callout}</p>}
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
      {phase === "playing" && id === "direction" && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="quiet-button justify-center" onClick={() => sceneRef.current?.input({ kind: "step", dir: -1 })}>
            ← Izquierda
          </button>
          <button type="button" className="quiet-button justify-center" onClick={() => sceneRef.current?.input({ kind: "step", dir: 1 })}>
            Derecha →
          </button>
        </div>
      )}
      {phase === "playing" && id === "rps" && (
        <div className="grid grid-cols-3 gap-2">
          {RPS_LABELS.map((label, i) => (
            <button
              key={label}
              type="button"
              className="quiet-button justify-center"
              onClick={() => sceneRef.current?.input({ kind: "choice", index: i as 0 | 1 | 2 })}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {phase !== "over" && (
        <button type="button" onClick={onCancel} className="quiet-button self-center">
          Salir
        </button>
      )}
    </div>
  );
}
