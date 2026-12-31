"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { playSound, readSoundOn, rememberSoundOn } from "@/lib/audio";
import { getSpecies } from "@/lib/game/species";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import type { WorldState } from "@/lib/world/world";
import type { Stage } from "@/lib/game/types";
import { IslandPortrait } from "./PixelSprite";
import { useGameAudio } from "./useGameAudio";
import { WorldView } from "./WorldView";

const TOUR: Array<{ island: IslandId; speciesId: string; stage: Stage; hour: number }> = [
  { island: "pradera", speciesId: "gazapo", stage: "teen", hour: 12 },
  { island: "playa", speciesId: "pato", stage: "teen", hour: 12 },
  { island: "bosque", speciesId: "hamster", stage: "teen", hour: 18 },
  { island: "nieve", speciesId: "perrito_shiba", stage: "teen", hour: 12 },
  { island: "luna", speciesId: "moko", stage: "teen", hour: 22 },
];

const SHORT_NAMES: Partial<Record<IslandId, string>> = { bosque: "Bosque" };

/** Paseo por las islas alrededor del inicio de sesión: logo, mascota y selector. */
export function LoginShowcase() {
  const [stop, setStop] = useState(0);
  const bubbleRef = useRef<HTMLDivElement>(null);
  // Cada parada, elegida o automática, reinicia la cuenta.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setStop((s) => (s + 1) % TOUR.length), 9000);
    return () => window.clearTimeout(id);
  }, [stop]);
  const islandName = (id: IslandId) => ISLANDS.find((i) => i.id === id)?.name ?? "";
  const state = useMemo<WorldState>(
    () => ({
      ...TOUR[stop],
      petId: `muestra-${stop}`,
      mood: "neutral",
      asleep: false,
      paused: false,
      eggProgress: 0,
      evoReady: false,
      poops: 0,
      grave: false,
    }),
    [stop]
  );
  // null hasta leer la preferencia guardada en este dispositivo.
  const [sound, setSound] = useState<boolean | null>(null);
  useEffect(() => setSound(readSoundOn()), []);
  useGameAudio({
    enabled: sound === true,
    // Una sola canción: cambiarla en cada isla la cortaría a medias.
    track: "pradera",
    island: TOUR[stop].island,
    weather: "sol",
    night: false,
    asleep: false,
    poops: 0,
    covered: false,
    prizes: 0,
    evoReady: false,
    need: null,
  });

  return (
    <>
      <WorldView state={state} zoomControls={false} bubbleRef={bubbleRef} label="Mascotas paseando por sus islas" />
      <div ref={bubbleRef} className="bubble-anchor" aria-hidden>
        <p key={stop} className="bubble">
          <span>{getSpecies(TOUR[stop].speciesId).name}</span>
        </p>
      </div>

      <h1 className="sr-only">Tamago</h1>
      <div className="login-logo font-display">
        {[..."Tamag"].map((letter, i) => (
          <span key={i} className="login-letter" style={{ "--i": i } as CSSProperties} aria-hidden>
            {letter}
          </span>
        ))}
        <button
          type="button"
          className="login-egg"
          aria-label="Ver otra mascota"
          onClick={() => {
            playSound("knock");
            setStop((s) => (s + 1) % TOUR.length);
          }}
        >
          <span key={stop} aria-hidden />
        </button>
      </div>

      <div className="login-islands" role="group" aria-label="Islas">
        {TOUR.map(({ island }, i) => (
          <button key={island} type="button" aria-pressed={i === stop} aria-label={islandName(island)} onClick={() => setStop(i)}>
            <IslandPortrait id={island} className="login-island w-full h-14 short:h-9" />
            <span aria-hidden>{SHORT_NAMES[island] ?? islandName(island)}</span>
          </button>
        ))}
      </div>
      {sound !== null && (
        <button
          type="button"
          className="zoom-button login-sound"
          aria-label={sound ? "Silenciar" : "Activar el sonido"}
          onClick={() => {
            rememberSoundOn(!sound);
            setSound(!sound);
          }}
        >
          {sound ? <Volume2 className="w-5 h-5" aria-hidden /> : <VolumeX className="w-5 h-5" aria-hidden />}
        </button>
      )}
    </>
  );
}
