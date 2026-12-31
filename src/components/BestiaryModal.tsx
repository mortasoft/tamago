"use client";

import { ChevronRight, Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { petVoice } from "@/lib/audio";
import { buildLineageTree } from "@/lib/game/evolution-tree";
import { PALETTES, type PaletteId } from "@/lib/game/personality";
import { EGG_SPECIES_BY_ID, LINEAGE_LABELS, LINEAGE_ORDER, STAGE_LABELS } from "@/lib/game/species";
import type { BestiaryEntryDTO, LineageId, Stage } from "@/lib/game/types";
import { useRemote } from "@/lib/use-remote";
import type { BestiaryScene } from "@/lib/world/bestiary-scene";
import { GameDialog, LoadError } from "./GameDialog";
import { CreatureSprite } from "./PixelSprite";

interface BestiaryResponse {
  entries: BestiaryEntryDTO[];
  unlockedCount: number;
  totalCount: number;
}

type Filter = "all" | LineageId;
const PALETTE_LIST = Object.keys(PALETTES) as PaletteId[];

export function BestiaryModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<BestiaryResponse>("/api/bestiary");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [palette, setPalette] = useState<PaletteId>("normal");
  const [sceneStatus, setSceneStatus] = useState<"loading" | "ready" | "flat">("loading");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BestiaryScene | null>(null);

  const filtered = useMemo(() => {
    const entries = data?.entries ?? [];
    if (filter === "all") return entries;
    return entries.filter((e) => e.lineage === filter);
  }, [data, filter]);

  const unlockedInFilter = useMemo(() => filtered.filter((e) => e.unlocked).length, [filtered]);

  // Selección activa: puede ser una especie del catálogo o el huevo del linaje.
  const active = useMemo(() => {
    if (!data) return null;
    if (selectedId && selectedId in EGG_SPECIES_BY_ID) {
      const egg = EGG_SPECIES_BY_ID[selectedId];
      return {
        ...egg,
        unlocked: true,
        unlockedAt: null,
        timesObtained: 0,
        isEgg: true,
      };
    }
    const found = data.entries.find((e) => e.id === selectedId) ?? filtered[0] ?? data.entries[0] ?? null;
    return found ? { ...found, isEgg: false } : null;
  }, [data, filtered, selectedId]);

  const tree = useMemo(() => {
    if (!data || !active) return [];
    return buildLineageTree(data.entries, active.lineage);
  }, [active, data]);

  useEffect(() => {
    if (status !== "ready" || !active) return;
    let alive = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void import("@/lib/world/bestiary-scene")
      .then(({ BestiaryScene: Scene }) => {
        if (!alive || !canvasRef.current) return;
        const scene = new Scene(canvasRef.current, calm);
        sceneRef.current = scene;
        setSceneStatus("ready");
      })
      .catch(() => alive && setSceneStatus("flat"));
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [status, Boolean(active)]);

  useEffect(() => {
    if (sceneStatus !== "ready" || !sceneRef.current || !active) return;
    sceneRef.current.show(active.id, active.stage as Stage, active.unlocked ? palette : "normal", active.unlocked);
  }, [active, palette, sceneStatus]);

  function handleSelect(id: string) {
    setSelectedId(id);
    setPalette("normal");
  }

  return (
    <GameDialog
      title="Bestiario 3D"
      subtitle={data ? `Descubiertas: ${data.unlockedCount} de ${data.totalCount}` : undefined}
      maxWidth={760}
      onClose={onClose}
    >
      {status === "loading" && (
        <p role="status" className="py-12 text-center text-sm font-bold">
          Cargando criaturas...
        </p>
      )}
      {status === "error" && (
        <LoadError
          message="No se pudo cargar el Bestiario. Revisa tu conexión."
          onRetry={() => void reload()}
        />
      )}
      {status === "ready" && data && (
        <>
          <label className="flex items-center gap-2 mb-2.5 shrink-0 text-sm font-extrabold">
            Linaje
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as Filter);
                setSelectedId(null);
              }}
              className="min-h-11 min-w-0 flex-1 sm:flex-none sm:w-56 rounded-xl border-2 border-[#1f2438]/30 bg-white px-3 text-base font-bold"
            >
              <option value="all">Todos</option>
              {LINEAGE_ORDER.map((lineage) => (
                <option key={lineage} value={lineage}>
                  {LINEAGE_LABELS[lineage]}
                </option>
              ))}
            </select>
            <span className="ml-auto text-sm tabular-nums">
              {unlockedInFilter}/{filtered.length}
            </span>
          </label>

          {/* Visor 3D tipo Pokédex */}
          {active && (
            <div className="bestiary-showcase shrink-0 mb-3">
              <div className="bestiary-stage">
                {sceneStatus === "flat" ? (
                  <CreatureSprite
                    speciesId={active.id}
                    palette={active.unlocked ? palette : "normal"}
                    size={112}
                    silhouette={!active.unlocked}
                  />
                ) : (
                  <canvas
                    ref={canvasRef}
                    className="bestiary-canvas"
                    aria-label={active.unlocked ? `Modelo 3D de ${active.name}` : "Silueta 3D de criatura secreta"}
                  />
                )}
                <span className="bestiary-drag-hint">Arrastra para girar</span>
              </div>

              <div className="min-w-0 flex-1 flex flex-col justify-between gap-2 text-[#1f2438]">
                <div>
                  <p className="font-display text-lg leading-tight">
                    {active.unlocked ? active.name : "Criatura secreta"}
                  </p>
                  <p className="text-xs font-extrabold opacity-75 mt-0.5">
                    {LINEAGE_LABELS[active.lineage]} · {STAGE_LABELS[active.stage]} · {active.element}
                  </p>
                  <p className="text-sm font-bold mt-1.5 leading-snug">
                    {active.unlocked ? active.description : `Pista: ${active.hint}`}
                  </p>
                </div>

                {active.unlocked && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {!active.isEgg && (
                      <>
                        <div className="flex items-center gap-1.5" role="group" aria-label="Paletas de color">
                          {PALETTE_LIST.map((p) => (
                            <button
                              key={p}
                              type="button"
                              title={PALETTES[p].name}
                              aria-label={PALETTES[p].name}
                              aria-pressed={palette === p}
                              onClick={() => setPalette(p)}
                              className={`bestiary-swatch ${palette === p ? "is-active" : ""}`}
                              style={{ backgroundColor: PALETTES[p].swatch }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            petVoice(active.id, active.stage as Stage, "happy", 0);
                            sceneRef.current?.celebrate();
                          }}
                          className="bestiary-voice-btn"
                        >
                          <Volume2 className="w-4 h-4" aria-hidden />
                          Escuchar voz
                        </button>
                      </>
                    )}
                    {!active.isEgg && (
                      <span className="text-xs font-extrabold opacity-75 ml-auto">
                        {active.timesObtained === 1 ? "Conseguida 1 vez" : `Conseguida ${active.timesObtained} veces`}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Árbol evolutivo del linaje */}
          {tree.length > 0 && (
            <div className="evo-tree shrink-0 mb-3" aria-label="Árbol evolutivo">
              {tree.map((col, idx) => (
                <div key={col.stage} className="evo-col-wrap">
                  <div className="evo-col">
                    <span className="evo-stage-label">{col.label}</span>
                    <div className="evo-nodes">
                      {col.species.map((node) => (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => handleSelect(node.id)}
                          aria-pressed={active?.id === node.id}
                          title={node.name}
                          className={`evo-node ${active?.id === node.id ? "is-active" : ""}`}
                        >
                          <CreatureSprite speciesId={node.id} size={34} silhouette={!node.unlocked} />
                        </button>
                      ))}
                    </div>
                  </div>
                  {idx < tree.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-45 evo-arrow" aria-hidden />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Cuadrícula de exploración */}
          <div className="min-h-0 overflow-y-auto p-1 grid grid-cols-3 sm:grid-cols-4 gap-2">
            {filtered.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={active?.id === entry.id}
                onClick={() => handleSelect(entry.id)}
                className={`rounded-2xl p-2 border-2 flex flex-col items-center text-center transition-colors ${
                  entry.unlocked ? "bg-white" : "bg-black/5 hover:bg-black/10"
                } ${
                  active?.id === entry.id
                    ? "border-[#1f2438]"
                    : entry.unlocked
                      ? "border-[#1f2438]/10"
                      : "border-transparent"
                }`}
              >
                <CreatureSprite speciesId={entry.id} size={52} silhouette={!entry.unlocked} />
                <span className="font-display text-xs mt-1 truncate max-w-full">
                  {entry.unlocked ? entry.name : "???"}
                </span>
                <span className="text-[11px] font-bold text-[#454c66]">{STAGE_LABELS[entry.stage]}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </GameDialog>
  );
}
