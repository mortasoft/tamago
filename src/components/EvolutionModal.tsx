"use client";

import { ArrowDown, Lock } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { evolutionPath } from "@/lib/game/evolution-paths";
import { STAGE_EVOLUTION_REQUIREMENTS } from "@/lib/game/simulation";
import { getSpecies, LINEAGE_LABELS, STAGE_LABELS } from "@/lib/game/species";
import type { BestiaryEntryDTO, PetDTO } from "@/lib/game/types";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";
import { CreatureSprite } from "./PixelSprite";

/** Lo que le falta a la mascota para dar el siguiente paso. */
function NextStep({ pet }: { pet: PetDTO }) {
  if (pet.pendingEvolutionSpeciesId) return <p className="evo-step is-next">¡{pet.name} ya puede evolucionar!</p>;
  if (pet.stage === "egg") return <p className="evo-step is-next">Calor: {Math.floor(pet.eggProgress)} de 100</p>;
  if (pet.stage === "adult") return null;
  const { minHours, minLevel } = STAGE_EVOLUTION_REQUIREMENTS[pet.stage];
  const hours = Math.min(minHours, Math.floor(pet.stageActiveMinutes / 60));
  return (
    <div className="evo-step is-next">
      <p>Próxima evolución</p>
      {[
        { label: "Horas en esta etapa", value: hours, goal: minHours },
        { label: "Nivel", value: Math.min(minLevel, pet.level), goal: minLevel },
      ].map((r) => (
        <div key={r.label} className="w-full">
          <p className="flex justify-between gap-3">
            <span>{r.label}</span>
            <span className="tabular-nums">{r.value} de {r.goal}</span>
          </p>
          <div role="meter" aria-label={r.label} aria-valuenow={r.value} aria-valuemin={0} aria-valuemax={r.goal} className="meter">
            <span style={{ width: `${(r.value / r.goal) * 100}%`, background: "#d98a00" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Línea evolutiva de la mascota actual: lo no descubierto se ve en sombra. */
export function EvolutionModal({ pet, onClose }: { pet: PetDTO; onClose: () => void }) {
  const { data, status, reload } = useRemote<{ entries: BestiaryEntryDTO[] }>("/api/bestiary");
  const lineage = getSpecies(pet.speciesId).lineage;
  const path = useMemo(() => evolutionPath(lineage), [lineage]);
  const unlocked = useMemo(
    () => new Set([pet.speciesId, ...(data?.entries ?? []).filter((e) => e.unlocked).map((e) => e.id)]),
    [data, pet.speciesId]
  );
  const forms = path.filter((s) => s.stage !== "egg").flatMap((s) => s.options);
  const known = forms.filter((o) => unlocked.has(o.id)).length;
  const here = path.findIndex((s) => s.stage === pet.stage);
  const current = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (status === "ready") current.current?.scrollIntoView({ block: "center" });
  }, [status]);

  return (
    <GameDialog
      title="Línea evolutiva"
      subtitle={status === "ready" ? `${LINEAGE_LABELS[lineage]} · ${known} de ${forms.length} descubiertas` : LINEAGE_LABELS[lineage]}
      onClose={onClose}
    >
      {status === "loading" && <p role="status" className="py-12 text-center text-sm font-bold">Cargando evoluciones...</p>}
      {status === "error" && <LoadError message="No se pudo cargar la línea evolutiva. Revisa tu conexión." onRetry={() => void reload()} />}
      {status === "ready" && (
        <>
          <p className="text-sm font-semibold">
            Su próxima forma depende de cómo la cuides y de lo que más hagáis: jugar, dar snacks o un poco de todo.
          </p>
          <ol className="mt-3">
            {path.map((step, i) => (
              <li key={step.stage}>
                {i > 0 && (
                  <div className="my-2.5 flex flex-col items-center gap-1 text-sm font-bold text-[#454c66]">
                    {i === here + 1 ? <NextStep pet={pet} /> : i > here + 1 ? <p>{step.needs}</p> : null}
                    <ArrowDown className="w-5 h-5" strokeWidth={2.6} aria-hidden />
                  </div>
                )}
                <h3 className="font-display text-base text-center mb-1.5">{STAGE_LABELS[step.stage]}</h3>
                <ul className="flex flex-wrap justify-center gap-2">
                  {step.options.map((o) => {
                    const isHere = o.id === pet.speciesId;
                    const open = step.stage === "egg" || unlocked.has(o.id);
                    return (
                      <li key={o.id} ref={isHere ? current : undefined} aria-current={isHere || undefined} className={`evo-form ${isHere ? "is-here" : open ? "" : "is-locked"}`}>
                        <span className="relative">
                          <CreatureSprite speciesId={o.id} palette={isHere ? pet.palette : "normal"} hat={isHere && step.stage !== "egg" ? pet.hat : null} size={92} silhouette={!open} />
                          {!open && (
                            <span className="evo-lock">
                              <Lock className="w-4 h-4" strokeWidth={2.6} aria-hidden />
                            </span>
                          )}
                        </span>
                        <strong className="text-sm font-extrabold leading-tight">
                          {open ? getSpecies(o.id).name : <><span aria-hidden>???</span><span className="sr-only">Sin descubrir</span></>}
                        </strong>
                        {isHere && <span className="text-xs font-extrabold">{pet.name} está aquí</span>}
                        {o.when.map((w) => <span key={w} className="text-xs font-semibold leading-snug">{w}</span>)}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </>
      )}
    </GameDialog>
  );
}
