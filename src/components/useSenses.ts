"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { quietFor } from "@/lib/audio";
import { Balance, Ear, toScreen, type Felt, type Heard } from "@/lib/senses";

export type Sense = "voice" | "motion";

/** Tras reaccionar se tapa los oídos un momento: si no, se contestaría a sí misma. */
const REST = 2600;
const OWN_SOUND = 450;
const LISTEN_EVERY = 45;

type MotionEvent = typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };

/**
 * Micrófono y movimiento. Se encienden solo al pedirlo y se apagan al salir de la app.
 * El sonido se analiza aquí mismo: ni se graba ni sale del dispositivo.
 */
export function useSenses({ onHeard, onFelt, onTilt }: { onHeard: (what: Heard) => void; onFelt: (what: Felt) => void; onTilt: (tilt: number) => void }) {
  const [voice, setVoice] = useState(false);
  const [motion, setMotion] = useState(false);
  const [problem, setProblem] = useState<{ sense: Sense; text: string } | null>(null);
  const handlers = useRef({ onHeard, onFelt, onTilt });
  useEffect(() => {
    handlers.current = { onHeard, onFelt, onTilt };
  });
  const stopMic = useRef<(() => void) | null>(null);
  const starting = useRef(false);
  const alive = useRef(true);

  const silence = useCallback(() => {
    stopMic.current?.();
    stopMic.current = null;
    setVoice(false);
  }, []);

  const listen = useCallback(async () => {
    if (starting.current || stopMic.current) return;
    setProblem(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem({ sense: "voice", text: "Este navegador no deja usar el micrófono aquí. Hace falta abrir Tamago con https." });
      return;
    }
    starting.current = true;
    try {
      // Sin supresión de ruido: el navegador toma una nota sostenida por un zumbido y la borra.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
      if (!alive.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const ctx = new AudioContext();
      void ctx.resume();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const ear = new Ear();
      let deafUntil = 0;
      const id = window.setInterval(() => {
        const now = performance.now();
        if (now < deafUntil) return ear.reset();
        let heard: Heard | null;
        // Si el juego hace ruido, deja de escuchar y se queda con lo que ya había oído.
        if (quietFor() < OWN_SOUND) heard = ear.flush();
        else {
          analyser.getFloatTimeDomainData(samples);
          heard = ear.push(samples, ctx.sampleRate, now);
        }
        if (!heard) return;
        deafUntil = now + REST;
        handlers.current.onHeard(heard);
      }, LISTEN_EVERY);
      stopMic.current = () => {
        window.clearInterval(id);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
      };
      // Si se retira el permiso o se desconecta el micrófono, el interruptor lo refleja.
      stream.getAudioTracks()[0]?.addEventListener("ended", silence);
      setVoice(true);
    } catch (error) {
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      setProblem({
        sense: "voice",
        text: denied ? "El micrófono está bloqueado. Permítelo en los ajustes del sitio y vuelve a intentarlo." : "No se encontró ningún micrófono que funcione.",
      });
    } finally {
      starting.current = false;
    }
  }, [silence]);

  const sway = useCallback(async () => {
    setProblem(null);
    const Motion = window.DeviceMotionEvent as MotionEvent | undefined;
    if (!Motion) {
      setProblem({ sense: "motion", text: "Este dispositivo no tiene sensor de movimiento." });
      return;
    }
    try {
      // Solo iPhone y iPad lo preguntan, y tiene que ser al tocar un botón.
      if (Motion.requestPermission && (await Motion.requestPermission()) !== "granted") {
        setProblem({ sense: "motion", text: "El navegador no da acceso al movimiento. Si lo bloqueaste, cierra Tamago, ábrelo de nuevo y permítelo." });
        return;
      }
      setMotion(true);
    } catch {
      setProblem({ sense: "motion", text: "No se pudo usar el sensor de movimiento." });
    }
  }, []);

  useEffect(() => {
    if (!motion) return;
    const balance = new Balance();
    let restUntil = 0;
    let felt = false;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (a?.x == null || a.y == null || a.z == null) return;
      felt = true;
      const now = performance.now();
      const [x, y] = toScreen(a.x, a.y, window.screen.orientation?.angle ?? 0);
      const what = balance.push(x, y, a.z, now);
      handlers.current.onTilt(balance.tilt);
      if (!what || now < restUntil) return;
      restUntil = now + REST;
      handlers.current.onFelt(what);
    };
    window.addEventListener("devicemotion", onMotion);
    // Un ordenador anuncia el sensor aunque no lo tenga: si no llega nada, se dice.
    const check = window.setTimeout(() => {
      if (felt) return;
      setMotion(false);
      setProblem({ sense: "motion", text: "Este dispositivo no tiene sensor de movimiento." });
    }, 1500);
    return () => {
      window.clearTimeout(check);
      window.removeEventListener("devicemotion", onMotion);
      handlers.current.onTilt(0);
    };
  }, [motion]);

  useEffect(() => {
    alive.current = true;
    const onHide = () => document.hidden && silence();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", onHide);
      stopMic.current?.();
      stopMic.current = null;
    };
  }, [silence]);

  return {
    voice,
    motion,
    problem,
    toggle: (sense: Sense) => {
      if (sense === "voice") return voice ? silence() : void listen();
      return motion ? setMotion(false) : void sway();
    },
  };
}
