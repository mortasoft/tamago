"use client";

import { Gift, Home, MessageCircle, PartyPopper, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { petVoice, playSound } from "@/lib/audio";
import { STAGE_LABELS } from "@/lib/game/species";
import { readBatterySaver } from "@/lib/graphics";
import { vibrate } from "@/lib/haptics";
import type { VisitIslandDTO } from "@/lib/visit-service";
import { ACTIVITY_TEXT, type Activity } from "@/lib/world/friends";
import type { WorldState } from "@/lib/world/world";
import { VisitNotePicker } from "./VisitNotePicker";
import { WorldView, type ActionPulse } from "./WorldView";

/** La mascota que viene de visita, entre las vecinas de la isla. */
const GUEST = "visita";

export function VisitIslandView({ initial }: { initial: VisitIslandDTO }) {
  const [visit, setVisit] = useState(initial);
  const [batterySaver, setBatterySaver] = useState(false);
  const [pulse, setPulse] = useState<ActionPulse | null>(null);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const played = useRef(initial.playedToday);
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
      residents: [
        ...(visit.guest
          ? [{ id: GUEST, speciesId: visit.guest.speciesId, palette: visit.guest.palette, trait: visit.guest.trait, guest: { stage: visit.guest.stage, hat: visit.guest.hat } }]
          : []),
        ...visit.residents,
      ],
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

  const awake = Boolean(visit.pet && visit.pet.stage !== "egg" && !visit.pet.asleep && !visit.pet.paused);
  const canPlay = Boolean(visit.guest && awake && visit.pet?.mood !== "sick");
  const play = () => setPulse((prev) => ({ id: (prev?.id ?? 0) + 1, action: `play:${GUEST}` }));

  // Nada más llegar, se buscan.
  useEffect(() => {
    if (!canPlay) return;
    const id = window.setTimeout(play, 3500);
    return () => window.clearTimeout(id);
  }, [canPlay]);

  function handlePlaydate(friendId: string, activity: Activity) {
    const friend = friendId === GUEST ? visit.guest : visit.residents.find((r) => r.id === friendId);
    if (!friend || !visit.pet) return;
    flash(`${visit.pet.name} y ${friend.name} ${ACTIVITY_TEXT[activity]}`);
    if (friendId !== GUEST || played.current) return;
    played.current = true;
    void fetch(`/api/visit/${encodeURIComponent(visit.code)}/play`, { method: "POST" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) played.current = false;
        else if (data.message) window.setTimeout(() => flash(data.message), 3400);
      })
      .catch(() => {
        played.current = false;
      });
  }

  async function sendNote(note: string) {
    if (sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/visit/${encodeURIComponent(visit.code)}/note`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setVisit((prev) => ({ ...prev, noteSentToday: true }));
      playSound(res.ok ? "sparkle" : "cancel");
      flash(data.message ?? data.error ?? "No se pudo dejar el mensaje.");
    } catch {
      playSound("cancel");
      flash("Sin conexión. Inténtalo de nuevo.");
    } finally {
      setSending(false);
      setWriting(false);
    }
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
        paused={writing}
        canPlayBall={awake}
        label={`Isla de ${visit.hostName}`}
        onPet={wave}
        onPlaydate={handlePlaydate}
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
            {(visit.guest || visit.guestAway) && (
              <p className="text-xs font-bold mt-0.5">{visit.guest ? `${visit.guest.name} ha venido contigo.` : visit.guestAway}</p>
            )}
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
          {canPlay && (
            <button type="button" onClick={play} className="sanctuary-btn sanctuary-btn-visit flex-1">
              <PartyPopper className="w-4 h-4 shrink-0" aria-hidden />
              Jugar juntas
            </button>
          )}
          {!visit.isOwn && visit.giftHasCoins && (
            <button type="button" disabled={visit.noteSentToday} onClick={() => setWriting(true)} className="sanctuary-btn sanctuary-btn-trip flex-1 disabled:opacity-60">
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden />
              {visit.noteSentToday ? "Mensaje dejado" : "Dejar mensaje"}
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
      {writing && <VisitNotePicker hostName={visit.hostName} busy={sending} onPick={(id) => void sendNote(id)} onClose={() => setWriting(false)} />}
    </main>
  );
}
