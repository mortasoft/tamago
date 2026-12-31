"use client";

import { Gift, Home, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { petVoice, playSound } from "@/lib/audio";
import { STAGE_LABELS } from "@/lib/game/species";
import { readBatterySaver } from "@/lib/graphics";
import { vibrate } from "@/lib/haptics";
import type { VisitIslandDTO } from "@/lib/visit-service";
import type { WorldState } from "@/lib/world/world";
import { WorldView, type ActionPulse } from "./WorldView";

export function VisitIslandView({ initial }: { initial: VisitIslandDTO }) {
  const [visit, setVisit] = useState(initial);
  const [batterySaver, setBatterySaver] = useState(false);
  const [pulse, setPulse] = useState<ActionPulse | null>(null);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    setBatterySaver(readBatterySaver());
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function flash(msg: string) {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }

  const world = useMemo<WorldState>(
    () => ({
      island: visit.island,
      petId: visit.pet ? `visit-${visit.code}` : null,
      speciesId: visit.pet?.speciesId ?? null,
      stage: visit.pet?.stage ?? "egg",
      mood: visit.pet?.mood ?? "happy",
      asleep: Boolean(visit.pet?.asleep),
      paused: Boolean(visit.pet?.paused),
      eggProgress: visit.pet?.eggProgress ?? 0,
      evoReady: false,
      poops: 0,
      grave: false,
      hour: visit.hour,
      day: visit.day,
      palette: visit.pet?.palette ?? "normal",
      hat: visit.pet?.hat ?? null,
      decor: visit.decor,
      residents: visit.residents,
    }),
    [visit]
  );

  function wave() {
    if (!visit.pet || visit.pet.stage === "egg" || visit.pet.asleep) return;
    setPulse((prev) => ({ id: (prev?.id ?? 0) + 1, action: "pose_wave" }));
    petVoice(visit.pet.speciesId, visit.pet.stage, "hello", 0);
    vibrate(10);
    flash(`¡${visit.pet.name} te saluda!`);
  }

  async function sendGift() {
    if (sending || visit.giftSentToday || visit.isOwn) return;
    setSending(true);
    try {
      const res = await fetch(`/api/visit/${encodeURIComponent(visit.code)}/gift`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setVisit((prev) => ({
          ...prev,
          giftSentToday: true,
          giftsReceived: prev.giftsReceived + (data.alreadySent ? 0 : 1),
        }));
        playSound("gift");
        vibrate(16);
        if (visit.pet && visit.pet.stage !== "egg" && !visit.pet.asleep) {
          setPulse((prev) => ({ id: (prev?.id ?? 0) + 1, action: "happy" }));
        }
        flash(data.message ?? "¡Regalo enviado!");
      } else {
        playSound("cancel");
        flash(data.message ?? "No se pudo enviar el regalo.");
      }
    } catch {
      playSound("cancel");
      flash("Sin conexión. Inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="hud visit-hud">
      <WorldView
        state={world}
        pulse={pulse}
        batterySaver={batterySaver}
        canPlayBall={Boolean(visit.pet && visit.pet.stage !== "egg" && !visit.pet.asleep && !visit.pet.paused)}
        label={`Isla de ${visit.hostName}`}
        onPet={wave}
        onBallCatch={() => flash(`¡${visit.pet?.name ?? "La mascota"} atrapó la pelota!`)}
      />

      <header className="visit-top">
        <div className="visit-pill">
          <div className="min-w-0">
            <h1 className="font-display text-base leading-tight truncate">Isla de {visit.hostName}</h1>
            <p className="text-xs font-bold opacity-80 truncate">
              {visit.pet
                ? `${visit.pet.name} · ${visit.pet.speciesName} · ${STAGE_LABELS[visit.pet.stage]} · Nv ${visit.pet.level}`
                : "Sin mascota activa"}
            </p>
          </div>
        </div>
        <Link href="/" className="visit-home-btn">
          <Home className="w-4 h-4 shrink-0" aria-hidden />
          Mi isla
        </Link>
      </header>

      {toast && (
        <p role="status" className="visit-toast">
          {toast}
        </p>
      )}

      <div className="visit-bottom">
        <div className="visit-bar">
          {visit.pet && visit.pet.stage !== "egg" && !visit.pet.asleep && (
            <button type="button" onClick={wave} className="sanctuary-btn sanctuary-btn-wave flex-1">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden />
              Saludar
            </button>
          )}
          {!visit.isOwn && (
            <button
              type="button"
              disabled={sending || visit.giftSentToday}
              onClick={() => void sendGift()}
              className="sanctuary-btn sanctuary-btn-celebrate flex-1 disabled:opacity-60"
            >
              <Gift className="w-4 h-4 shrink-0" aria-hidden />
              {visit.giftSentToday ? "Regalo enviado hoy" : sending ? "Enviando..." : visit.giftHasCoins ? "Dejar regalo (+5)" : "Dejar regalo"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
