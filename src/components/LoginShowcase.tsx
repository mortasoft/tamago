"use client";

import { useEffect, useMemo, useState } from "react";
import type { IslandId } from "@/lib/world/island-list";
import type { WorldState } from "@/lib/world/world";
import type { Stage } from "@/lib/game/types";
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
  return <WorldView state={state} label="Mascotas paseando por sus islas" />;
}
