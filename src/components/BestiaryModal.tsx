"use client";

import { Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { petVoice } from "@/lib/audio";
import { buildLineageTree } from "@/lib/game/evolution-tree";
import { PALETTES, type PaletteId } from "@/lib/game/personality";
import { EGG_SPECIES_BY_ID, getEggSpeciesIdForLineage, LINEAGE_LABELS, LINEAGE_ORDER, STAGE_LABELS } from "@/lib/game/species";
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

const PALETTE_LIST = Object.keys(PALETTES) as PaletteId[];

export function BestiaryModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<BestiaryResponse>("/api/bestiary");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [palette, setPalette] = useState<PaletteId>("normal");
  const [sceneStatus, setSceneStatus] = useState<"loading" | "ready" | "flat">("loading");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BestiaryScene | null>(null);

  // Se abre por lo último que descubrió. Puede elegirse una especie del catálogo o el huevo de la línea.
  const active = useMemo(() => {
    if (!data) return null;
    if (selectedId && selectedId in EGG_SPECIES_BY_ID) {
      return { ...EGG_SPECIES_BY_ID[selectedId], unlocked: true, unlockedAt: null, timesObtained: 0, isEgg: true };
    }
    const latest = data.entries.filter((e) => e.unlocked).sort((x, y) => (y.unlockedAt ?? "").localeCompare(x.unlockedAt ?? ""))[0];
    const found = data.entries.find((e) => e.id === selectedId) ?? latest ?? data.entries[0] ?? null;
    return found ? { ...found, isEgg: false } : null;
  }, [data, selectedId]);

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

  const family = data?.entries.filter((e) => e.lineage === active?.lineage) ?? [];

  function openLineage(lineage: LineageId) {
    const list = data?.entries.filter((e) => e.lineage === lineage) ?? [];
    handleSelect((list.find((e) => e.unlocked) ?? list[0]).id);
  }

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
          {active && (
            <>
              <div role="group" aria-label="Línea" className="lineage-tabs shrink-0">
                {LINEAGE_ORDER.map((lineage) => (
                  <button
                    key={lineage}
                    type="button"
                    aria-label={LINEAGE_LABELS[lineage]}
                    title={LINEAGE_LABELS[lineage]}
                    aria-pressed={active.lineage === lineage}
                    onClick={() => openLineage(lineage)}
                  >
                    <CreatureSprite speciesId={getEggSpeciesIdForLineage(lineage)} size={36} className="w-9 h-9 max-w-full" />
                  </button>
                ))}
              </div>
              <h3 className="mt-1 mb-1.5 sm:my-2 flex shrink-0 items-baseline justify-between gap-3 font-display text-base">
                {LINEAGE_LABELS[active.lineage]}
                <span className="font-sans text-sm font-extrabold tabular-nums">
                  {family.filter((e) => e.unlocked).length} de {family.length}
                </span>
              </h3>
            </>
          )}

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
                    {STAGE_LABELS[active.stage]} · {active.element}
                  </p>
                  <p className="text-[0.8125rem] sm:text-sm font-semibold mt-1 leading-snug">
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
                      <span className="text-xs font-extrabold text-[#454c66] sm:ml-auto">
                        {active.timesObtained === 1 ? "Conseguida 1 vez" : `Conseguida ${active.timesObtained} veces`}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* La línea entera, por etapas: es a la vez el árbol y el catálogo. */}
          <div role="group" aria-label="Especies de la línea" className="evo-tree">
            {tree.map((col) => (
              <div key={col.stage} role="group" aria-label={col.label} className="evo-col">
                <span className="evo-stage-label" aria-hidden>{col.label}</span>
                <div className="evo-nodes">
                  {col.species.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => handleSelect(node.id)}
                      aria-pressed={active?.id === node.id}
                      aria-label={node.unlocked ? node.name : "Sin descubrir"}
                      title={node.name}
                      className={`evo-node ${active?.id === node.id ? "is-active" : node.unlocked ? "" : "is-locked"}`}
                    >
                      <CreatureSprite speciesId={node.id} className="w-10 h-10 sm:w-16 sm:h-16" silhouette={!node.unlocked} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </GameDialog>
  );
}
