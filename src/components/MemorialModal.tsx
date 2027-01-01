"use client";

import { ChevronLeft, ChevronRight, Flame, Flower2, LayoutGrid, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { petVoice, playSound } from "@/lib/audio";
import { STAGE_LABELS } from "@/lib/game/species";
import type { MemorialEntryDTO } from "@/lib/game/types";
import { vibrate } from "@/lib/haptics";
import { useRemote } from "@/lib/use-remote";
import { addTribute, canAddTribute, readTributes, saveTributes, TRIBUTE_LIMITS, type TributeMap } from "@/lib/world/memorial";
import type { MemorialScene } from "@/lib/world/memorial-scene";
import { CreatureSprite } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
const sameDay = (e: MemorialEntryDTO) => DATE.format(new Date(e.bornAt)) === DATE.format(new Date(e.diedAt));

export function MemorialModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<{ entries: MemorialEntryDTO[] }>("/api/memorial");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MemorialScene | null>(null);
  const [sceneStatus, setSceneStatus] = useState<"loading" | "ready" | "flat">("loading");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [tributes, setTributes] = useState<TributeMap>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  /** Todas las lápidas a la vez. */
  const [overview, setOverview] = useState(false);
  const labelsRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);

  const entries = data?.entries ?? [];
  const active = entries[selectedIdx] ?? null;
  const many = entries.length > 1;
  const manyRef = useRef(many);
  manyRef.current = many;
  const activeRef = useRef<MemorialEntryDTO | null>(null);
  activeRef.current = active;

  const count = entries.length;
  const step = useCallback((by: 1 | -1) => {
    if (count > 1) setSelectedIdx((i) => (i + by + count) % count);
  }, [count]);
  const stepRef = useRef(step);
  stepRef.current = step;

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
          onSwipe: (by) => stepRef.current(by),
          onZoom: (out) => setOverview(out && manyRef.current),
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
    if (sceneStatus !== "ready") return;
    sceneRef.current?.setLabels(labelsRef.current);
    sceneRef.current?.setOverview(overview);
  }, [overview, sceneStatus]);

  // La cámara encuadra el hueco que queda entre la cabecera y la ficha.
  useEffect(() => {
    const stage = stageRef.current;
    if (sceneStatus !== "ready" || !stage) return;
    const measure = () => {
      const { left, top, width, height } = stage.getBoundingClientRect();
      sceneRef.current?.setFrame({ left, top, width, height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    measure();
    return () => observer.disconnect();
  }, [sceneStatus]);

  // La miniatura elegida siempre queda a la vista.
  useEffect(() => {
    const row = thumbsRef.current;
    const thumb = row?.children[selectedIdx] as HTMLElement | undefined;
    if (row && thumb) row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.offsetWidth) / 2, behavior: "smooth" });
  }, [count, overview, selectedIdx]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (overview) setOverview(false);
        else onClose();
      } else if (overview) return;
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, overview, step]);

  function handleTribute(kind: "flower" | "candle") {
    if (!active || !canAddTribute(activeTributes, kind)) return;
    const next = addTribute(tributes, active.id, kind);
    setTributes(next);
    saveTributes(next);
    vibrate(12);
    if (kind === "flower") {
      const count = next[active.id].flowers;
      sceneRef.current?.leaveFlowers(selectedIdx, count);
      playSound("sparkle");
      flash(
        count >= TRIBUTE_LIMITS.flower
          ? `El jardín de ${active.name} ya está lleno de flores.`
          : `Dejaste flores para ${active.name}.`
      );
    } else {
      const count = next[active.id].candles;
      sceneRef.current?.lightCandle(selectedIdx, count);
      playSound("warm");
      flash(
        count >= TRIBUTE_LIMITS.candle
          ? `Todas las velas brillan por ${active.name}.`
          : `Encendiste una vela por ${active.name}.`
      );
    }
  }

  const activeTributes = active ? (tributes[active.id] ?? { flowers: 0, candles: 0 }) : { flowers: 0, candles: 0 };
  const canLeaveFlower = canAddTribute(activeTributes, "flower");
  const canLightCandle = canAddTribute(activeTributes, "candle");

  return (
    <div className="memorial-screen" role="dialog" aria-modal="true" aria-label="Jardín del Recuerdo">
      {sceneStatus === "flat" ? (
        <div className="memorial-flat-bg">
          {active && <CreatureSprite speciesId={active.speciesId} palette={active.palette} size={156} />}
        </div>
      ) : (
        <canvas ref={canvasRef} className="memorial-canvas" aria-label="Escena 3D del Jardín del Recuerdo" />
      )}

      {many && (
        <div ref={labelsRef} className="memorial-labels" data-flat={sceneStatus === "flat" ? "" : undefined} inert={!overview} role="group" aria-label="Todos los recuerdos">
          {entries.map((entry, idx) => (
            <button
              key={entry.id}
              type="button"
              aria-current={idx === selectedIdx}
              className="memorial-label"
              onClick={() => {
                setSelectedIdx(idx);
                setOverview(false);
              }}
            >
              <CreatureSprite speciesId={entry.speciesId} palette={entry.palette} size={72} />
              <span>{entry.name}</span>
            </button>
          ))}
        </div>
      )}

      <header className="memorial-top">
        <div className="memorial-pill">
          <Sparkles className="w-4 h-4 text-[#ffe082]" aria-hidden />
          <span className="font-display text-sm whitespace-nowrap">Jardín del Recuerdo</span>
          {status === "ready" && (
            <span className="memorial-count memorial-position">
              {entries.length === 0 ? "En calma" : !many ? "1 recuerdo" : overview ? entries.length : `${selectedIdx + 1} de ${entries.length}`}
            </span>
          )}
        </div>
        <button type="button" onClick={onClose} className="memorial-close" aria-label="Salir del Memorial">
          <X className="w-5 h-5" strokeWidth={2.6} aria-hidden />
        </button>
      </header>

      <div className="memorial-body" data-overview={overview ? "" : undefined}>
      <div ref={stageRef} className="memorial-stage">
        {many && !overview && (
          <>
            <button type="button" aria-label="Recuerdo anterior" className="memorial-arrow" onClick={() => step(-1)}>
              <ChevronLeft className="w-7 h-7" strokeWidth={2.6} aria-hidden />
            </button>
            <button type="button" aria-label="Recuerdo siguiente" className="memorial-arrow" onClick={() => step(1)}>
              <ChevronRight className="w-7 h-7" strokeWidth={2.6} aria-hidden />
            </button>
          </>
        )}
        {toast && (
          <p role="status" className="memorial-toast">
            {toast}
          </p>
        )}
      </div>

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

        {status === "ready" && active && overview && (
          <button type="button" className="memorial-action-btn memorial-back-btn" onClick={() => setOverview(false)}>
            Volver con {active.name}
          </button>
        )}

        {status === "ready" && active && !overview && (
          <div className="memorial-plaque">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0" aria-live="polite">
                <h2 className="font-display text-xl leading-tight break-words line-clamp-2">{active.name}</h2>
                <p className="text-sm font-bold">
                  {active.speciesName} · {STAGE_LABELS[active.stage]} · Nivel {active.level}
                </p>
              </div>
              {many && (
                <button type="button" className="memorial-all-btn" onClick={() => setOverview(true)}>
                  <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden />
                  Ver todos
                </button>
              )}
            </div>

            <p className="memorial-story">
              {active.daysLived === 0 ? "Estuvo contigo menos de un día" : active.daysLived === 1 ? "Estuvo 1 día contigo" : `Estuvo ${active.daysLived} días contigo`}
              {active.gamesWon > 0 && ` y ganó ${active.gamesWon === 1 ? "1 juego" : `${active.gamesWon} juegos`}`}.
              <span>
                {sameDay(active) ? DATE.format(new Date(active.diedAt)) : `${DATE.format(new Date(active.bornAt))} – ${DATE.format(new Date(active.diedAt))}`} · {active.deathCause}
              </span>
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!canLeaveFlower}
                onClick={() => handleTribute("flower")}
                className="memorial-tribute-btn memorial-tribute-flower"
              >
                <Flower2 className="w-4 h-4 shrink-0" aria-hidden />
                <span>Dejar flores</span>
                {activeTributes.flowers > 0 && (
                  <b className="tabular-nums">
                    {activeTributes.flowers}/{TRIBUTE_LIMITS.flower}
                  </b>
                )}
              </button>
              <button
                type="button"
                disabled={!canLightCandle}
                onClick={() => handleTribute("candle")}
                className="memorial-tribute-btn memorial-tribute-candle"
              >
                <Flame className="w-4 h-4 shrink-0" aria-hidden />
                <span>Encender vela</span>
                {activeTributes.candles > 0 && (
                  <b className="tabular-nums">
                    {activeTributes.candles}/{TRIBUTE_LIMITS.candle}
                  </b>
                )}
              </button>
            </div>

            {many && (
              <div ref={thumbsRef} className="memorial-thumbs" role="group" aria-label="Elegir recuerdo">
                {entries.map((entry, idx) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-label={entry.name}
                    aria-current={idx === selectedIdx}
                    onClick={() => setSelectedIdx(idx)}
                    className="memorial-thumb"
                  >
                    <CreatureSprite speciesId={entry.speciesId} palette={entry.palette} size={36} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
