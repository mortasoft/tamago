"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { EvolvePhase, World, WorldAction, WorldState } from "@/lib/world/world";
import { CreatureSprite } from "./PixelSprite";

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
  onPet?: () => void;
  onPoop?: () => void;
  /** La mascota se acuesta y se apaga la luz, o despierta y se enciende. */
  onDark?: (dark: boolean) => void;
  onEvolve?: (phase: EvolvePhase) => void;
}

/** Lienzo 3D a pantalla completa. Three.js se descarga aparte para no frenar la carga. */
export function WorldView({ state, pulse, paused = false, label, bubbleRef, onPet, onPoop, onDark, onEvolve }: WorldViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "flat">("loading");
  const latest = useRef({ state, onPet, onPoop, onDark, onEvolve, paused });

  useEffect(() => {
    latest.current = { state, onPet, onPoop, onDark, onEvolve, paused };
  });

  useEffect(() => {
    let alive = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/world")
      .then(({ World: Engine }) => {
        if (!alive || !canvasRef.current) return;
        const world = new Engine(canvasRef.current, calm, {
          onPet: () => latest.current.onPet?.(),
          onPoop: () => latest.current.onPoop?.(),
          onDark: (dark) => latest.current.onDark?.(dark),
          onEvolve: (phase) => latest.current.onEvolve?.(phase),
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
        world.setState(latest.current.state);
        if (latest.current.paused) world.setRunning(false);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("flat"));
    return () => {
      alive = false;
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [bubbleRef]);

  useEffect(() => {
    worldRef.current?.setState(state);
  }, [state]);

  useEffect(() => {
    worldRef.current?.setRunning(!paused);
  }, [paused]);

  const lastPet = useRef({ petId: state.petId, speciesId: state.speciesId, stage: state.stage });
  useEffect(() => {
    const prev = lastPet.current;
    lastPet.current = { petId: state.petId, speciesId: state.speciesId, stage: state.stage };
    if (status !== "flat" || prev.petId !== state.petId || prev.stage === "egg" || prev.speciesId === state.speciesId) return;
    latest.current.onEvolve?.("reveal");
    latest.current.onEvolve?.("end");
  }, [status, state.petId, state.speciesId, state.stage]);

  // Sin 3D no hay paseo hasta la cama: la luz sigue al estado.
  useEffect(() => {
    if (status === "flat") latest.current.onDark?.(state.asleep);
  }, [status, state.asleep]);

  useEffect(() => {
    if (pulse) worldRef.current?.act(pulse.action);
  }, [pulse]);

  return (
    <div className="world" role="img" aria-label={label}>
      {status === "flat" ? (
        <div className="absolute inset-0 grid place-items-center">
          {state.speciesId && <CreatureSprite speciesId={state.speciesId} size={180} />}
        </div>
      ) : (
        <canvas ref={canvasRef} className={`world-canvas ${status === "ready" ? "opacity-100" : "opacity-0"}`} />
      )}
    </div>
  );
}
