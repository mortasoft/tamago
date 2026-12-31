"use client";

import { useEffect, useRef } from "react";
import { listenForGestures, playSound, setSoundEnabled, setSoundscape, type Soundscape } from "@/lib/audio";

interface GameAudioInput extends Soundscape {
  enabled: boolean;
  /** Premios por recoger: cuando suben, suena un aviso. */
  prizes: number;
  evoReady: boolean;
  /** Lo que pide ahora la mascota, si pide algo. */
  need: string | null;
}

/** Une el sonido con lo que pasa en pantalla: música, ambiente, botones y avisos. */
export function useGameAudio({ enabled, prizes, evoReady, need, track, island, weather, night, asleep, poops, covered }: GameAudioInput) {
  useEffect(() => listenForGestures(), []);

  useEffect(() => {
    setSoundEnabled(enabled);
    return () => setSoundEnabled(false);
  }, [enabled]);

  useEffect(() => {
    setSoundscape({ track, island, weather, night, asleep, poops, covered });
  }, [track, island, weather, night, asleep, poops, covered]);

  // Un solo oyente para todos los botones: ninguno se queda mudo.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest("button, a, summary") : null;
      if (!button || button.closest("[data-silent]")) return;
      if (button.getAttribute("role") === "switch") playSound("toggle");
      else playSound("tap", { rate: button.getAttribute("aria-pressed") === null ? 1 : 1.25 });
    };
    const onInput = (e: Event) => {
      if (e.target instanceof HTMLInputElement && e.target.type === "text") playSound("type", { rate: 1 + (e.target.value.length % 5) * 0.12 });
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("input", onInput, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("input", onInput, true);
    };
  }, []);

  const before = useRef({ prizes, evoReady, need });
  useEffect(() => {
    const prev = before.current;
    before.current = { prizes, evoReady, need };
    if (evoReady && !prev.evoReady) playSound("evoReady");
    else if (prizes > prev.prizes) playSound("badge");
    else if (need && need !== prev.need) playSound("alert");
  }, [prizes, evoReady, need]);
}
