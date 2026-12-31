"use client";

import { ChevronLeft, ChevronRight, GraduationCap, MapPin, PartyPopper, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { petVoice, playSound } from "@/lib/audio";
import { getSpecies } from "@/lib/game/species";
import { knownTricks, TRICKS, type TrickBook } from "@/lib/game/tricks";
import type { ResidentDTO } from "@/lib/game/types";
import { vibrate } from "@/lib/haptics";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { addCheer, islandsWithResidents, readCheers, saveCheers, type CheerMap } from "@/lib/world/sanctuary";
import type { SanctuaryScene } from "@/lib/world/sanctuary-scene";
import { CreatureSprite } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });

interface SanctuaryModalProps {
  residents: ResidentDTO[];
  tricks: Record<string, TrickBook>;
  onTravel?: (island: IslandId) => void;
  onClose: () => void;
}

export function SanctuaryModal({ residents, tricks, onTravel, onClose }: SanctuaryModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SanctuaryScene | null>(null);
  const [sceneStatus, setSceneStatus] = useState<"loading" | "ready" | "flat">("loading");
  const [islandFilter, setIslandFilter] = useState<IslandId | "all">("all");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [cheers, setCheers] = useState<CheerMap>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const presentIslands = useMemo(() => islandsWithResidents(residents), [residents]);
  const visible = useMemo(
    () => (islandFilter === "all" ? residents : residents.filter((r) => r.island === islandFilter)),
    [islandFilter, residents]
  );
  const active = visible[selectedIdx] ?? null;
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
            if (!r) return;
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
  }, [sceneStatus, visible]);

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

            <div className={`grid gap-2 ${onTravel ? "grid-cols-3" : "grid-cols-2"}`}>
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
            </div>

            {visible.length > 1 && (
              <div className="sanctuary-ribbon">
                <button
                  type="button"
                  aria-label="Graduada anterior"
                  className="sanctuary-nav-btn"
                  onClick={() => setSelectedIdx((i) => (i - 1 + visible.length) % visible.length)}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden />
                </button>
                <div className="sanctuary-thumbs" role="tablist" aria-label="Elegir graduada">
                  {visible.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === selectedIdx}
                      onClick={() => setSelectedIdx(idx)}
                      className={`sanctuary-thumb ${idx === selectedIdx ? "is-active" : ""}`}
                    >
                      <CreatureSprite speciesId={r.speciesId} palette={r.palette} hat="birrete" size={28} className="shrink-0" />
                      <span className="truncate max-w-[5.5rem]">{r.name}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Siguiente graduada"
                  className="sanctuary-nav-btn"
                  onClick={() => setSelectedIdx((i) => (i + 1) % visible.length)}
                >
                  <ChevronRight className="w-4 h-4" aria-hidden />
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
