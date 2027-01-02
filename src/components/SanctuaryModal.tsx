"use client";

import { ChevronLeft, ChevronRight, Compass, Gift, GraduationCap, MapPin, PartyPopper, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { petVoice, playSound } from "@/lib/audio";
import type { Haul } from "@/lib/expedition-service";
import { destination, formatWait, TRIP_LIMIT } from "@/lib/game/expeditions";
import { getSpecies } from "@/lib/game/species";
import { knownTricks, TRICKS, type TrickBook } from "@/lib/game/tricks";
import type { ResidentDTO } from "@/lib/game/types";
import { vibrate } from "@/lib/haptics";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { addCheer, isAway, isBack, islandsWithResidents, readCheers, saveCheers, type CheerMap } from "@/lib/world/sanctuary";
import type { SanctuaryScene } from "@/lib/world/sanctuary-scene";
import { HaulPanel, TripPicker } from "./ExpeditionPanel";
import type { Send } from "./game-ui";
import { CreatureSprite } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });

/** Graduadas que caben a la vez en la cinta. */
const RIBBON = 4;

interface SanctuaryModalProps {
  residents: ResidentDTO[];
  tricks: Record<string, TrickBook>;
  onSend: Send;
  onTravel?: (island: IslandId) => void;
  onClose: () => void;
}

export function SanctuaryModal({ residents, tricks, onSend, onTravel, onClose }: SanctuaryModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SanctuaryScene | null>(null);
  const [sceneStatus, setSceneStatus] = useState<"loading" | "ready" | "flat">("loading");
  const [islandFilter, setIslandFilter] = useState<IslandId | "all">("all");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [cheers, setCheers] = useState<CheerMap>({});
  const [toast, setToast] = useState<string | null>(null);
  /** Eligiendo destino o mirando lo que ha traído. */
  const [planning, setPlanning] = useState(false);
  const [haul, setHaul] = useState<{ who: ResidentDTO; message: string; haul: Haul } | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  const toastTimer = useRef<number | null>(null);

  const presentIslands = useMemo(() => islandsWithResidents(residents), [residents]);
  const visible = useMemo(
    () => (islandFilter === "all" ? residents : residents.filter((r) => r.island === islandFilter)),
    [islandFilter, residents]
  );
  const active = visible[selectedIdx] ?? null;
  // La página de la cinta sigue siempre a la elegida, también si se toca en la plaza.
  const ribbon = Math.floor(selectedIdx / RIBBON);
  const ribbons = Math.ceil(visible.length / RIBBON);
  const awayIds = visible.filter((r) => isAway(r, now)).map((r) => r.id).join();
  const away = active !== null && isAway(active, now);
  const back = active !== null && isBack(active, now);
  const visibleRef = useRef<ResidentDTO[]>([]);
  visibleRef.current = visible;

  const flash = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    setCheers(readCheers());
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    setSelectedIdx(0);
  }, [islandFilter]);

  useEffect(() => setPlanning(false), [islandFilter, selectedIdx]);

  useEffect(() => {
    let alive = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/sanctuary-scene")
      .then(({ SanctuaryScene: Scene }) => {
        if (!alive || !canvasRef.current) return;
        const scene = new Scene(canvasRef.current, calm, {
          onSelect: (index) => setSelectedIdx(index),
          onResidentTap: (index) => {
            const r = visibleRef.current[index];
            if (!r || isAway(r)) return;
            petVoice(r.speciesId, getSpecies(r.speciesId).stage, "hello", 0);
            flash(`¡${r.name} te saluda muy feliz!`);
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
    if (sceneStatus !== "ready" || !sceneRef.current) return;
    sceneRef.current.setResidents(visible);
    // También cuando una llega de viaje con la plaza abierta.
  }, [sceneStatus, visible, awayIds]);

  useEffect(() => {
    if (sceneStatus !== "ready" || !sceneRef.current || !visible.length) return;
    sceneRef.current.select(selectedIdx);
  }, [sceneStatus, selectedIdx, visible.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && visible.length > 1) {
        setSelectedIdx((i) => (i - 1 + visible.length) % visible.length);
      } else if (e.key === "ArrowRight" && visible.length > 1) {
        setSelectedIdx((i) => (i + 1) % visible.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, visible.length]);

  function handleCelebrate() {
    if (!active) return;
    const next = addCheer(cheers, active.id);
    setCheers(next);
    saveCheers(next);
    vibrate(14);
    sceneRef.current?.celebrate(selectedIdx);
    playSound("badge");
    petVoice(active.speciesId, getSpecies(active.speciesId).stage, "happy", 0);
    flash(`¡Aplauso para ${active.name}!`);
  }

  function handleWave() {
    if (!active) return;
    vibrate(10);
    sceneRef.current?.wave(selectedIdx);
    petVoice(active.speciesId, getSpecies(active.speciesId).stage, "hello", 0);
    flash(`¡${active.name} te saluda!`);
  }

  async function trip(body: { op: "trip"; petId: string; island: IslandId } | { op: "welcome"; petId: string }) {
    if (!active || busy) return;
    setBusy(true);
    const who = active;
    const result = await onSend("/api/progress", body);
    setBusy(false);
    setPlanning(false);
    setNow(Date.now());
    if (result.ok && result.haul) {
      setHaul({ who, message: result.message, haul: result.haul });
      petVoice(who.speciesId, getSpecies(who.speciesId).stage, "happy", 0);
      vibrate(20);
    } else flash(result.message);
  }

  const out = residents.filter((r) => r.trip).length;
  const islandName = (id: IslandId) => ISLANDS.find((i) => i.id === id)?.name ?? id;
  const known = active ? knownTricks(tricks[active.id]) : [];
  const cheerCount = active ? (cheers[active.id] ?? 0) : 0;

  return (
    <div className="sanctuary-screen" role="dialog" aria-modal="true" aria-label="Santuario">
      {sceneStatus === "flat" ? (
        <div className="sanctuary-flat-bg">
          {active && <CreatureSprite speciesId={active.speciesId} palette={active.palette} hat="birrete" size={160} />}
        </div>
      ) : (
        <canvas ref={canvasRef} className="sanctuary-canvas" aria-label="Escena 3D de la Plaza del Santuario" />
      )}

      <div className="sanctuary-top-wrap">
        <header className="sanctuary-top">
          <div className="sanctuary-pill">
            <GraduationCap className="w-5 h-5 text-[#c77d00]" aria-hidden />
            <span className="font-display text-sm">Santuario</span>
            <span className="sanctuary-count">
              {residents.length === 0 ? "En espera" : residents.length === 1 ? "1 graduada" : `${residents.length} graduadas`}
            </span>
          </div>
          <button type="button" onClick={onClose} className="sanctuary-close" aria-label="Salir del Santuario">
            <X className="w-5 h-5" strokeWidth={2.6} aria-hidden />
          </button>
        </header>

        {presentIslands.length > 1 && (
          <nav className="sanctuary-filters" aria-label="Filtrar por isla">
            <button
              type="button"
              className={`sanctuary-filter ${islandFilter === "all" ? "is-active" : ""}`}
              onClick={() => setIslandFilter("all")}
            >
              Todas ({residents.length})
            </button>
            {presentIslands.map((id) => (
              <button
                key={id}
                type="button"
                className={`sanctuary-filter ${islandFilter === id ? "is-active" : ""}`}
                onClick={() => setIslandFilter(id)}
              >
                {islandName(id)}
              </button>
            ))}
          </nav>
        )}
      </div>

      {toast && (
        <p role="status" className="sanctuary-toast">
          {toast}
        </p>
      )}

      <div className="sanctuary-bottom">
        {residents.length === 0 ? (
          <div className="sanctuary-plaque text-center space-y-3">
            <p className="font-display text-lg">La plaza está lista</p>
            <p className="text-sm font-semibold opacity-85">
              Aún no vive nadie aquí. Cuando una mascota adulta y tú os conozcáis bien, podrá graduarse desde su ficha.
            </p>
            <button type="button" onClick={onClose} className="sanctuary-btn sanctuary-btn-celebrate self-center px-6">
              Volver
            </button>
          </div>
        ) : haul ? (
          <HaulPanel {...haul} onDone={() => setHaul(null)} />
        ) : active && planning ? (
          <TripPicker who={active} busy={busy} onGo={(island) => void trip({ op: "trip", petId: active.id, island })} onBack={() => setPlanning(false)} />
        ) : active ? (
          <div className="sanctuary-plaque">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl leading-tight truncate">{active.name}</h2>
                <p className="text-xs font-bold opacity-75">
                  {getSpecies(active.speciesId).name} · Graduada el {DATE.format(new Date(active.graduatedAt))}
                </p>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#fff1c2] text-[#7a4b00] text-[11px] font-extrabold">
                Gen {active.generation}
              </span>
            </div>

            <div className="sanctuary-chips">
              <span>Nivel {active.level}</span>
              <span>Isla {islandName(active.island)}</span>
              {known.length > 0 && <span>Sabe {TRICKS.filter((t) => known.includes(t.id)).map((t) => t.name.toLowerCase()).join(", ")}</span>}
              {active.friendship > 0 && <span>{active.friendship === 1 ? "1 rato" : `${active.friendship} ratos`} de juego con las tuyas</span>}
              {cheerCount > 0 && <span>🎉 {cheerCount} {cheerCount === 1 ? "aplauso" : "aplausos"}</span>}
            </div>

            {active.trip && (
              <div className="trip-status">
                <Compass className="w-5 h-5 shrink-0" aria-hidden />
                <p className="min-w-0 flex-1">
                  {back
                    ? "¡Ha vuelto! Trae la mochila llena."
                    : `De expedición en ${destination(active.trip.island)?.label ?? "otra isla"}. Vuelve en ${formatWait(new Date(active.trip.returnsAt).getTime() - now)}.`}
                </p>
                {back && (
                  <button type="button" disabled={busy} onClick={() => void trip({ op: "welcome", petId: active.id })} className="sanctuary-btn sanctuary-btn-visit">
                    <Gift className="w-4 h-4 shrink-0" aria-hidden />
                    Recibirla
                  </button>
                )}
              </div>
            )}
            {!active.trip && (
              <button type="button" disabled={out >= TRIP_LIMIT} onClick={() => setPlanning(true)} className="sanctuary-btn sanctuary-btn-trip">
                <Compass className="w-4 h-4 shrink-0" aria-hidden />
                <span>{out >= TRIP_LIMIT ? "Ya hay dos de expedición" : "Mandar de expedición"}</span>
              </button>
            )}

            {!away && <div className={`grid gap-2 ${onTravel ? "grid-cols-3" : "grid-cols-2"}`}>
              <button type="button" onClick={handleCelebrate} className="sanctuary-btn sanctuary-btn-celebrate">
                <PartyPopper className="w-4 h-4 shrink-0" aria-hidden />
                <span>Celebrar</span>
              </button>
              <button type="button" onClick={handleWave} className="sanctuary-btn sanctuary-btn-wave">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden />
                <span>Saludar</span>
              </button>
              {onTravel && (
                <button type="button" onClick={() => onTravel(active.island)} className="sanctuary-btn sanctuary-btn-visit">
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden />
                  <span>Ir a su isla</span>
                </button>
              )}
            </div>}

            {visible.length > 1 && (
              <div className="sanctuary-ribbon">
                {ribbons > 1 && (
                  <button type="button" aria-label="Graduadas anteriores" disabled={ribbon === 0} className="sanctuary-nav-btn" onClick={() => setSelectedIdx((ribbon - 1) * RIBBON)}>
                    <ChevronLeft className="w-4 h-4" aria-hidden />
                  </button>
                )}
                <div className="sanctuary-thumbs" role="group" aria-label={`Elegir graduada, página ${ribbon + 1} de ${ribbons}`}>
                  {visible.slice(ribbon * RIBBON, (ribbon + 1) * RIBBON).map((r, i) => {
                    const idx = ribbon * RIBBON + i;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        aria-pressed={idx === selectedIdx}
                        onClick={() => setSelectedIdx(idx)}
                        className={`sanctuary-thumb ${idx === selectedIdx ? "is-active" : ""}`}
                      >
                        <CreatureSprite speciesId={r.speciesId} palette={r.palette} hat="birrete" size={36} />
                        <span className="truncate max-w-full">{r.name}</span>
                      </button>
                    );
                  })}
                </div>
                {ribbons > 1 && (
                  <button type="button" aria-label="Más graduadas" disabled={ribbon === ribbons - 1} className="sanctuary-nav-btn" onClick={() => setSelectedIdx((ribbon + 1) * RIBBON)}>
                    <ChevronRight className="w-4 h-4" aria-hidden />
                  </button>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
