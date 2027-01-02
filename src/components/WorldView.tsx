"use client";

import { ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { petSong, petVoice, playSound } from "@/lib/audio";
import type { Temper } from "@/lib/world/habits";
import type { ForageKind } from "@/lib/game/weather-effects";
import type { DeathPhase } from "@/lib/world/death-timing";
import type { Activity } from "@/lib/world/friends";
import type { EvolvePhase, World, WorldAction, WorldState } from "@/lib/world/world";
import { CreatureSprite, IconSprite } from "./PixelSprite";

const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.2;
const ZOOM_STEP = 1.22;

export interface ActionPulse {
  id: number;
  action: WorldAction;
}

interface WorldViewProps {
  state: WorldState;
  /** Cada id nuevo reproduce su acción una vez. */
  pulse?: ActionPulse | null;
  paused?: boolean;
  label: string;
  /** Elemento que sigue a la cabeza de la mascota. */
  bubbleRef?: RefObject<HTMLElement | null>;
  zoomControls?: boolean;
  batterySaver?: boolean;
  canPlayBall?: boolean;
  onPet?: () => void;
  onPoop?: () => void;
  /** La mascota se acuesta y se apaga la luz, o despierta y se enciende. */
  onDark?: (dark: boolean) => void;
  onEvolve?: (phase: EvolvePhase) => void;
  onDeath?: (phase: DeathPhase) => void;
  onBusy?: (busy: boolean) => void;
  onNest?: () => void;
  onResident?: (id: string) => void;
  onGraduated?: () => void;
  onBallCatch?: () => void;
  onDecorInteract?: (itemId: string, text: string) => void;
  onPlaydate?: (friendId: string, activity: Activity) => void;
  onTemper?: (temper: Temper) => void;
  onChallenger?: () => void;
  onPuddle?: () => void;
  onForage?: (kind: ForageKind) => void;
  onTreasure?: () => void;
  /** Acceso directo al mundo para la cámara de fotos. */
  worldRef?: RefObject<World | null>;
}

/** Lienzo 3D a pantalla completa. Three.js se descarga aparte para no frenar la carga. */
export function WorldView({
  state,
  pulse,
  paused = false,
  label,
  bubbleRef,
  zoomControls = true,
  batterySaver = false,
  canPlayBall = false,
  onPet,
  onPoop,
  onDark,
  onEvolve,
  onDeath,
  onBusy,
  onNest,
  onResident,
  onGraduated,
  onBallCatch,
  onDecorInteract,
  onPlaydate,
  onTemper,
  onChallenger,
  onPuddle,
  onForage,
  onTreasure,
  worldRef: outerRef,
}: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "flat">("loading");
  const [zoom, setZoom] = useState(1);
  const latest = useRef({ state, batterySaver, onPet, onPoop, onDark, onEvolve, onDeath, onBusy, onNest, onResident, onGraduated, onBallCatch, onDecorInteract, onPlaydate, onTemper, onChallenger, onPuddle, onForage, onTreasure, paused });

  useEffect(() => {
    latest.current = { state, batterySaver, onPet, onPoop, onDark, onEvolve, onDeath, onBusy, onNest, onResident, onGraduated, onBallCatch, onDecorInteract, onPlaydate, onTemper, onChallenger, onPuddle, onForage, onTreasure, paused };
  });

  useEffect(() => {
    let alive = true;
    let lostTimer: number | null = null;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/world")
      .then(({ World: Engine }) => {
        if (!alive || !canvasRef.current) return;
        const world = new Engine(canvasRef.current, calm, {
          onPet: () => latest.current.onPet?.(),
          onPoop: () => latest.current.onPoop?.(),
          onDark: (dark) => latest.current.onDark?.(dark),
          onEvolve: (phase) => latest.current.onEvolve?.(phase),
          onDeath: (phase) => latest.current.onDeath?.(phase),
          onBusy: (busy) => latest.current.onBusy?.(busy),
          onNest: () => latest.current.onNest?.(),
          onResident: (id) => latest.current.onResident?.(id),
          onGraduated: () => latest.current.onGraduated?.(),
          onBallCatch: () => latest.current.onBallCatch?.(),
          onDecorInteract: (itemId, text) => latest.current.onDecorInteract?.(itemId, text),
          onPlaydate: (friendId, activity) => latest.current.onPlaydate?.(friendId, activity),
          onTemper: (temper) => latest.current.onTemper?.(temper),
          onChallenger: () => latest.current.onChallenger?.(),
          onPuddle: () => latest.current.onPuddle?.(),
          onForage: (kind) => latest.current.onForage?.(kind),
          onTreasure: () => latest.current.onTreasure?.(),
          onSing: petSong,
          onSound: playSound,
          onVoice: petVoice,
          onZoom: (next) => setZoom(next),
          onContextLost: (lost) => {
            if (lostTimer !== null) {
              window.clearTimeout(lostTimer);
              lostTimer = null;
            }
            if (lost) {
              lostTimer = window.setTimeout(() => {
                if (alive) setStatus("flat");
              }, 2500);
            }
          },
          onBubble: (x, y) => {
            const el = bubbleRef?.current;
            if (!el) return;
            const half = el.offsetWidth / 2 + 10;
            const left = Math.max(half, Math.min(window.innerWidth - half, x));
            el.style.transform = `translate(${left}px, ${y}px) translate(-50%, -100%)`;
            el.style.setProperty("--tail", `${Math.max(-half + 34, Math.min(half - 34, x - left))}px`);
          },
        });
        worldRef.current = world;
        if (outerRef) outerRef.current = world;
        world.setBatterySaver(latest.current.batterySaver);
        world.setState(latest.current.state);
        if (latest.current.paused) world.setRunning(false);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("flat"));
    return () => {
      alive = false;
      if (lostTimer !== null) window.clearTimeout(lostTimer);
      worldRef.current?.dispose();
      worldRef.current = null;
      if (outerRef) outerRef.current = null;
    };
  }, [bubbleRef, outerRef]);

  useEffect(() => {
    worldRef.current?.setState(state);
  }, [state]);

  useEffect(() => {
    worldRef.current?.setBatterySaver(batterySaver);
  }, [batterySaver]);

  useEffect(() => {
    worldRef.current?.setRunning(!paused);
  }, [paused]);

  useEffect(() => {
    if (!zoomControls || paused || status !== "ready") return;
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        worldRef.current?.zoomBy(ZOOM_STEP);
      } else if (e.key === "-") {
        e.preventDefault();
        worldRef.current?.zoomBy(1 / ZOOM_STEP);
      } else if (e.key === "0") {
        e.preventDefault();
        worldRef.current?.resetZoom();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomControls, paused, status]);

  const lastPet = useRef({ petId: state.petId, speciesId: state.speciesId, stage: state.stage });
  useEffect(() => {
    const prev = lastPet.current;
    lastPet.current = { petId: state.petId, speciesId: state.speciesId, stage: state.stage };
    if (status !== "flat" || prev.petId !== state.petId || prev.stage === "egg" || prev.speciesId === state.speciesId) return;
    latest.current.onEvolve?.("reveal");
    latest.current.onEvolve?.("end");
  }, [status, state.petId, state.speciesId, state.stage]);

  // Sin 3D la despedida se cuenta solo con texto.
  const dying = Boolean(state.dying);
  useEffect(() => {
    if (status !== "flat" || !dying) return;
    latest.current.onDeath?.("fall");
    const ids = ([["soul", 2500], ["grave", 5500], ["end", 9000]] as const).map(([phase, ms]) =>
      window.setTimeout(() => latest.current.onDeath?.(phase), ms)
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [status, dying]);

  // Sin 3D no hay paseo hasta la cama: la luz sigue al estado.
  useEffect(() => {
    if (status === "flat") latest.current.onDark?.(state.asleep);
  }, [status, state.asleep]);

  useEffect(() => {
    if (pulse?.action === "graduate" && !worldRef.current) {
      // Sin 3D la despedida es solo el mensaje.
      const id = window.setTimeout(() => latest.current.onGraduated?.(), 1200);
      return () => window.clearTimeout(id);
    }
    if (pulse) worldRef.current?.act(pulse.action);
  }, [pulse]);

  const zoomChanged = Math.abs(zoom - 1) > 0.03;

  return (
    <div className="world" role="img" aria-label={label}>
      {status === "flat" ? (
        <div className="absolute inset-0 grid place-items-center">
          {state.speciesId && <CreatureSprite speciesId={state.speciesId} palette={state.palette} hat={state.hat} size={180} />}
        </div>
      ) : (
        <canvas ref={canvasRef} className={`world-canvas ${status === "ready" ? "opacity-100" : "opacity-0"}`} />
      )}

      {zoomControls && status === "ready" && !paused && (
        <div className="zoom-controls" role="group" aria-label="Controles de cámara e interacción">
          {canPlayBall && (
            <button
              type="button"
              className="zoom-button world-ball-button"
              aria-label="Lanzar pelota"
              title="Lanzar pelota"
              onClick={() => worldRef.current?.throwBall()}
            >
              <IconSprite name="ball" size={26} className="w-6 h-6" />
            </button>
          )}
          <button
            type="button"
            className="zoom-button"
            aria-label="Acercar"
            disabled={zoom >= MAX_ZOOM - 0.02}
            onClick={() => worldRef.current?.zoomBy(ZOOM_STEP)}
          >
            <ZoomIn className="w-5 h-5" strokeWidth={2.4} aria-hidden />
          </button>
          {zoomChanged && (
            <button
              type="button"
              className="zoom-button zoom-reset"
              aria-label="Restablecer zoom al 100%"
              onClick={() => worldRef.current?.resetZoom()}
            >
              {Math.round(zoom * 100)}%
            </button>
          )}
          <button
            type="button"
            className="zoom-button"
            aria-label="Alejar"
            disabled={zoom <= MIN_ZOOM + 0.02}
            onClick={() => worldRef.current?.zoomBy(1 / ZOOM_STEP)}
          >
            <ZoomOut className="w-5 h-5" strokeWidth={2.4} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
