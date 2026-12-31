"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { readSoundOn, rememberSoundOn } from "@/lib/audio";
import type { IslandId } from "@/lib/world/island-list";
import type { WorldState } from "@/lib/world/world";
import type { Stage } from "@/lib/game/types";
import { useGameAudio } from "./useGameAudio";
import { WorldView } from "./WorldView";

const TOUR: Array<{ island: IslandId; speciesId: string; stage: Stage; hour: number }> = [
  { island: "pradera", speciesId: "gazapo", stage: "teen", hour: 12 },
  { island: "playa", speciesId: "pato", stage: "teen", hour: 12 },
  { island: "bosque", speciesId: "hamster", stage: "teen", hour: 18 },
  { island: "nieve", speciesId: "perrito_shiba", stage: "teen", hour: 12 },
  { island: "luna", speciesId: "moko", stage: "teen", hour: 22 },
];

/** Paseo por las islas detrás del inicio de sesión. */
export function LoginShowcase() {
  const [stop, setStop] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setStop((s) => (s + 1) % TOUR.length), 7500);
    return () => window.clearInterval(id);
  }, []);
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
      <WorldView state={state} zoomControls={false} label="Mascotas paseando por sus islas" />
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
