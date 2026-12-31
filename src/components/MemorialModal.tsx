"use client";

import { ChevronLeft, ChevronRight, Flame, Flower2, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { petVoice, playSound } from "@/lib/audio";
import { STAGE_LABELS } from "@/lib/game/species";
import type { MemorialEntryDTO } from "@/lib/game/types";
import { vibrate } from "@/lib/haptics";
import { useRemote } from "@/lib/use-remote";
import { addTribute, readTributes, saveTributes, type TributeMap } from "@/lib/world/memorial";
import type { MemorialScene } from "@/lib/world/memorial-scene";
import { CreatureSprite } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });

export function MemorialModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<{ entries: MemorialEntryDTO[] }>("/api/memorial");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MemorialScene | null>(null);
  const [sceneStatus, setSceneStatus] = useState<"loading" | "ready" | "flat">("loading");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [tributes, setTributes] = useState<TributeMap>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const entries = data?.entries ?? [];
  const active = entries[selectedIdx] ?? null;
  const activeRef = useRef<MemorialEntryDTO | null>(null);
  activeRef.current = active;

  const flash = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    setTributes(readTributes());
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/memorial-scene")
      .then(({ MemorialScene: Scene }) => {
        if (!alive || !canvasRef.current) return;
        const scene = new Scene(canvasRef.current, calm, {
          onSelect: (index) => setSelectedIdx(index),
          onSpiritTap: () => {
            const current = activeRef.current;
            if (!current) return;
            petVoice(current.speciesId, current.stage, "happy", 0);
            flash(`${current.name} te saluda desde las estrellas.`);
          },
        });
        sceneRef.current = scene;
        setSceneStatus("ready");
      })
      .catch(() => alive && setSceneStatus("flat"));
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [flash]);

  useEffect(() => {
    if (sceneStatus !== "ready" || !sceneRef.current || status !== "ready") return;
    sceneRef.current.setEntries(entries, readTributes());
  }, [entries, sceneStatus, status]);

  useEffect(() => {
    if (sceneStatus !== "ready" || !sceneRef.current || !entries.length) return;
    sceneRef.current.select(selectedIdx);
  }, [entries.length, sceneStatus, selectedIdx]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && entries.length > 1) {
        setSelectedIdx((i) => (i - 1 + entries.length) % entries.length);
      } else if (e.key === "ArrowRight" && entries.length > 1) {
        setSelectedIdx((i) => (i + 1) % entries.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entries.length, onClose]);

  function handleTribute(kind: "flower" | "candle") {
    if (!active) return;
    const next = addTribute(tributes, active.id, kind);
    setTributes(next);
    saveTributes(next);
    vibrate(12);
    if (kind === "flower") {
      sceneRef.current?.leaveFlowers(selectedIdx);
      playSound("sparkle");
      flash(`Dejaste flores para ${active.name}.`);
    } else {
      sceneRef.current?.lightCandle(selectedIdx, next[active.id].candles);
      playSound("warm");
      flash(`Encendiste una vela por ${active.name}.`);
    }
  }

  const activeTributes = active ? (tributes[active.id] ?? { flowers: 0, candles: 0 }) : { flowers: 0, candles: 0 };

  return (
    <div className="memorial-screen" role="dialog" aria-modal="true" aria-label="Jardín del Recuerdo">
      {sceneStatus === "flat" ? (
        <div className="memorial-flat-bg">
          {active && <CreatureSprite speciesId={active.speciesId} size={156} />}
        </div>
      ) : (
        <canvas ref={canvasRef} className="memorial-canvas" aria-label="Escena 3D del Jardín del Recuerdo" />
      )}

      <header className="memorial-top">
        <div className="memorial-pill">
          <Sparkles className="w-4 h-4 text-[#ffe082]" aria-hidden />
          <span className="font-display text-sm">Jardín del Recuerdo</span>
          {status === "ready" && (
            <span className="memorial-count">
              {entries.length === 0 ? "En calma" : entries.length === 1 ? "1 estrella" : `${entries.length} estrellas`}
            </span>
          )}
        </div>
        <button type="button" onClick={onClose} className="memorial-close" aria-label="Salir del Memorial">
          <X className="w-5 h-5" strokeWidth={2.6} aria-hidden />
        </button>
      </header>

      {toast && (
        <p role="status" className="memorial-toast">
          {toast}
        </p>
      )}

      <div className="memorial-bottom">
        {status === "loading" && (
          <div className="memorial-plaque text-center">
            <p role="status" className="text-sm font-bold">
              Entrando al Jardín...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="memorial-plaque text-center space-y-3">
            <p role="alert" className="text-sm font-bold">
              No se pudo cargar el Memorial. Revisa tu conexión.
            </p>
            <button type="button" onClick={() => void reload()} className="memorial-action-btn">
              Reintentar
            </button>
          </div>
        )}

        {status === "ready" && entries.length === 0 && (
          <div className="memorial-plaque text-center space-y-3">
            <p className="font-display text-lg">El jardín está en calma</p>
            <p className="text-sm font-semibold opacity-85">
              Aún no has perdido ninguna mascota. Cada recuerdo brillará aquí bajo las estrellas.
            </p>
            <button type="button" onClick={onClose} className="memorial-action-btn">
              Volver
            </button>
          </div>
        )}

        {status === "ready" && active && (
          <div className="memorial-plaque">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl leading-tight truncate">{active.name}</h2>
                <p className="text-xs font-bold opacity-80">
                  {active.speciesName} · {STAGE_LABELS[active.stage]}
                </p>
              </div>
              <p className="shrink-0 text-[11px] font-bold opacity-75 text-right tabular-nums">
                {DATE.format(new Date(active.bornAt))}
                <br />
                {DATE.format(new Date(active.diedAt))}
              </p>
            </div>

            <div className="memorial-chips">
              <span>Nivel {active.level}</span>
              <span>{active.daysLived === 1 ? "1 día contigo" : `${active.daysLived} días contigo`}</span>
              <span>{active.gamesWon === 1 ? "1 juego ganado" : `${active.gamesWon} juegos ganados`}</span>
              <span className="memorial-chip-cause">Recuerdo: {active.deathCause}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTribute("flower")}
                className="memorial-tribute-btn memorial-tribute-flower"
              >
                <Flower2 className="w-4 h-4 shrink-0" aria-hidden />
                <span>Dejar flores</span>
                {activeTributes.flowers > 0 && <b className="tabular-nums">{activeTributes.flowers}</b>}
              </button>
              <button
                type="button"
                onClick={() => handleTribute("candle")}
                className="memorial-tribute-btn memorial-tribute-candle"
              >
                <Flame className="w-4 h-4 shrink-0" aria-hidden />
                <span>Encender vela</span>
                {activeTributes.candles > 0 && <b className="tabular-nums">{activeTributes.candles}</b>}
              </button>
            </div>

            {entries.length > 1 && (
              <div className="memorial-ribbon">
                <button
                  type="button"
                  aria-label="Mascota anterior"
                  className="memorial-nav-btn"
                  onClick={() => setSelectedIdx((i) => (i - 1 + entries.length) % entries.length)}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden />
                </button>
                <div className="memorial-thumbs" role="tablist" aria-label="Elegir recuerdo">
                  {entries.map((entry, idx) => (
                    <button
                      key={entry.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === selectedIdx}
                      onClick={() => setSelectedIdx(idx)}
                      className={`memorial-thumb ${idx === selectedIdx ? "is-active" : ""}`}
                    >
                      <CreatureSprite speciesId={entry.speciesId} size={28} className="shrink-0" />
                      <span className="truncate max-w-[5.5rem]">{entry.name}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Siguiente mascota"
                  className="memorial-nav-btn"
                  onClick={() => setSelectedIdx((i) => (i + 1) % entries.length)}
                >
                  <ChevronRight className="w-4 h-4" aria-hidden />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
