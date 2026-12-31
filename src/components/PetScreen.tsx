"use client";

import { useEffect, useState } from "react";
import { getSpecies, LINEAGE_LABELS, LINEAGE_ORDER, STAGE_LABELS } from "@/lib/game/species";
import { getMood, getNeeds, LOW_STAT, MOOD_LABELS } from "@/lib/game/mood";
import type { EggLineageChoice, MemorialEntryDTO, PetDTO } from "@/lib/game/types";
import { CreatureSprite, IconSprite } from "./PixelSprite";

const EGG_PREVIEW_ID: Record<EggLineageChoice, string> = {
  random: "egg",
  aves: "egg_aves",
  conejos: "egg_conejos",
  roedores: "egg_roedores",
  cachorros: "egg_cachorros",
  clasica: "egg_clasica",
};

interface PetScreenProps {
  pet: PetDTO | null;
  latestMemorial: MemorialEntryDTO | null;
  effect: "none" | "feed_meal" | "feed_snack" | "clean" | "heal" | "happy";
  statusMessage: string | null;
  /** Fallo de la última operación; se queda visible hasta reintentar o cerrar. */
  error: { text: string; retry?: () => void } | null;
  offline: boolean;
  /** El cursor A/B/C está sobre el botón de la pantalla. */
  ctaSelected: boolean;
  isBusy: boolean;
  onCreateEgg: (name: string, eggLineage: EggLineageChoice) => Promise<boolean>;
  onWarmEgg: () => void;
  onHatchEgg: () => void;
  onConfirmEvolution: () => void;
  onOpenMemorial: () => void;
  onOpenHelp: () => void;
}

function StatBar({
  label,
  value,
  color,
  night,
  className = "",
}: {
  label: string;
  value: number;
  color: string;
  night: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const low = pct < LOW_STAT;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div
        className={`flex justify-between text-[clamp(0.72rem,calc(var(--u)*2.4),0.95rem)] font-extrabold leading-none tabular-nums ${
          low
            ? night
              ? "text-[#ffb3c1]"
              : "text-[#a30f34]"
            : night
              ? "text-indigo-100"
              : "text-[#1d3322]"
        }`}
      >
        <span>{label}</span>
        <span>{low ? `¡${pct}%!` : `${pct}%`}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`h-[clamp(0.5rem,calc(var(--u)*1.7),0.85rem)] rounded-full overflow-hidden border ${
          night ? "bg-[#0d1024] border-indigo-300/50" : "bg-[#24412b] border-[#24412b]"
        }`}
      >
        <div
          className="h-full transition-[width] duration-300"
          style={{ width: `${pct}%`, backgroundColor: low ? "#ff7a90" : color }}
        />
      </div>
    </div>
  );
}

function ErrorNotice({ error }: { error: NonNullable<PetScreenProps["error"]> }) {
  return (
    <div
      role="alert"
      className="w-full rounded-xl bg-white border-2 border-[#a30f34] text-[#7a0a26] px-3 py-1.5 flex items-center justify-between gap-2 text-left text-xs font-extrabold"
    >
      <span>{error.text}</span>
      {error.retry && (
        <button
          type="button"
          onClick={error.retry}
          className="shrink-0 min-h-11 px-3 rounded-lg bg-[#a30f34] text-white"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}

export function PetScreen({
  pet,
  latestMemorial,
  effect,
  statusMessage,
  error,
  offline,
  ctaSelected,
  isBusy,
  onCreateEgg,
  onWarmEgg,
  onHatchEgg,
  onConfirmEvolution,
  onOpenMemorial,
  onOpenHelp,
}: PetScreenProps) {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [eggName, setEggName] = useState("");
  const [eggLineage, setEggLineage] = useState<EggLineageChoice>("random");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 620);
    return () => window.clearInterval(id);
  }, []);

  async function handleSubmitEgg(e: React.FormEvent) {
    e.preventDefault();
    if (!eggName.trim() || creating) return;
    setCreating(true);
    try {
      if (await onCreateEgg(eggName.trim(), eggLineage)) setEggName("");
    } finally {
      setCreating(false);
    }
  }

  // Sin mascota activa → incubar nuevo huevo (o mostrar último memorial)
  if (!pet || pet.status === "dead") {
    const deadPet = pet?.status === "dead" ? pet : null;
    return (
      <div className="lcd-screen rounded-2xl p-[clamp(1rem,calc(var(--u)*3.6),1.75rem)] min-h-[clamp(300px,calc(var(--u)*76),600px)] wide:min-h-0 compact:min-h-0 tiny:p-3 flex flex-col items-center justify-center text-center overflow-hidden">
        <div className="lcd-scanlines absolute inset-0 rounded-2xl" />
        <div className="relative z-10 w-full flex flex-col items-center gap-[clamp(0.5rem,calc(var(--u)*2),1rem)]">
          {deadPet || latestMemorial ? (
            <div className="w-full rounded-xl bg-white/55 border border-[#4b7548]/30 p-2.5 flex items-center gap-3 text-left">
              <IconSprite name="grave" size={34} label="Memorial" />
              <div className="min-w-0 flex-1">
                <p className="font-pixel text-xs text-[#1d3322] truncate">
                  {deadPet ? `${deadPet.name} nos dejó` : `${latestMemorial!.name} en Memorial`}
                </p>
                <p className="text-xs font-bold text-[#2f4f36] compact:truncate wide:truncate">
                  {deadPet
                    ? deadPet.deathCause ?? "Descuido prolongado"
                    : latestMemorial!.deathCause}
                </p>
                <button
                  type="button"
                  onClick={onOpenMemorial}
                  className="min-h-11 -my-1.5 text-xs font-extrabold underline text-[#174a3e] compact:hidden wide:hidden"
                >
                  Ver Memorial
                </button>
              </div>
            </div>
          ) : (
            <p className="font-pixel text-sm text-[#1d3322]">
              ¡INCUBA TU HUEVO!
            </p>
          )}

          <div
            className={`animate-egg-wobble my-1 wide:hidden tiny:hidden ${
              deadPet || latestMemorial ? "compact:hidden" : ""
            }`}
          >
            <CreatureSprite
              speciesId={EGG_PREVIEW_ID[eggLineage]}
              frame={0}
              size={96}
              className={
                deadPet || latestMemorial
                  ? "w-20 h-20"
                  : "compact:w-20 compact:h-20 w-[clamp(86px,calc(var(--u)*25),190px)] h-[clamp(86px,calc(var(--u)*25),190px)]"
              }
              label="Nuevo huevo"
            />
          </div>

          <form onSubmit={handleSubmitEgg} className="w-full flex flex-col gap-[clamp(0.45rem,calc(var(--u)*1.7),0.75rem)]">
            <label className="flex items-center gap-2 text-sm font-extrabold text-[#1d3322]">
              Huevo
              <select
                value={eggLineage}
                onChange={(e) => setEggLineage(e.target.value as EggLineageChoice)}
                className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-[#4b7548] bg-white px-3 text-base font-bold text-[#1f2438]"
              >
                <option value="random">Sorpresa</option>
                {LINEAGE_ORDER.map((lineage) => (
                  <option key={lineage} value={lineage}>
                    {LINEAGE_LABELS[lineage]}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="pet-name" className="text-[clamp(0.7rem,calc(var(--u)*2.6),0.95rem)] font-extrabold text-[#2a4230]">
              Elige un nombre para tu mascota
            </label>
            <input
              id="pet-name"
              type="text"
              value={eggName}
              onChange={(e) => setEggName(e.target.value)}
              maxLength={40}
              placeholder="Ej. Mochi, Chispita, Kiwi..."
              className="w-full rounded-xl border-2 border-[#4b7548] bg-white placeholder:text-[#5d6b60] px-3 py-[clamp(0.5rem,calc(var(--u)*1.8),0.85rem)] text-center text-base font-bold text-[#1f2438] focus:border-[#1f7558]"
            />
            <button
              type="submit"
              disabled={!eggName.trim() || creating}
              className="min-h-11 w-full rounded-xl bg-[#1f7558] hover:bg-[#1a634b] text-white font-pixel text-[clamp(0.75rem,calc(var(--u)*2.8),1rem)] py-[clamp(0.625rem,calc(var(--u)*2.2),0.95rem)] shadow-[0_4px_0_#124535] active:translate-y-[2px] active:shadow-[0_2px_0_#124535] transition disabled:opacity-50"
            >
              {creating ? "PREPARANDO..." : "COMENZAR AVENTURA"}
            </button>
            {error && <ErrorNotice error={error} />}
            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-11 text-sm font-extrabold underline text-[#174a3e] compact:hidden wide:hidden"
            >
              ¿Cómo se juega?
            </button>
          </form>
        </div>
      </div>
    );
  }

  const species = getSpecies(pet.speciesId);
  const night = pet.isSleeping;
  const paused = pet.status === "paused";
  const isEgg = pet.stage === "egg";
  const eggReady = isEgg && pet.eggProgress >= 100;
  const evoReady = Boolean(pet.pendingEvolutionSpeciesId);
  const asleep = pet.isSleeping;
  const mood = getMood(pet);
  const displayMood =
    !isEgg &&
    !paused &&
    !pet.isSick &&
    !asleep &&
    (effect === "happy" ||
      effect === "feed_meal" ||
      effect === "feed_snack" ||
      effect === "clean" ||
      effect === "heal")
      ? "happy"
      : mood;
  const need = paused ? undefined : getNeeds(pet)[0];
  const xpPct = Math.min(100, Math.round((pet.xp / Math.max(1, pet.xpForNextLevel)) * 100));

  const spriteAnim = paused
    ? ""
    : displayMood === "happy"
      ? "animate-pet-happy"
      : evoReady && !asleep
        ? "animate-evo-flash"
        : isEgg
          ? "animate-egg-wobble"
          : asleep
            ? "animate-pet-sleep"
            : displayMood === "sick"
              ? "animate-pet-sick"
              : displayMood === "sad" || displayMood === "tired"
                ? "animate-pet-droop"
                : "animate-pet-bob";
  const moodLabel = MOOD_LABELS[displayMood].toLowerCase();
  const ctaRing = ctaSelected ? "outline-3 outline-offset-2 outline-[#1f2438]" : "";
  const ctaRingNight = ctaSelected ? "outline-3 outline-offset-2 outline-white" : "";
  const pill =
    "px-2.5 py-0.5 rounded-full font-pixel text-[clamp(0.7rem,calc(var(--u)*2.4),0.9rem)]";

  return (
    <div
      className={`${
        night ? "lcd-screen-night" : "lcd-screen"
      } rounded-2xl p-[clamp(0.75rem,calc(var(--u)*3.2),1.5rem)] min-h-[clamp(310px,calc(var(--u)*78),620px)] wide:min-h-0 wide:h-full compact:min-h-0 compact:p-2 flex flex-col justify-between wide:grid wide:grid-cols-[minmax(0,1fr)_clamp(6.75rem,18vw,10rem)] wide:grid-rows-[auto_1fr] wide:gap-x-4 overflow-hidden relative transition-colors duration-500`}
    >
      <div className="lcd-scanlines absolute inset-0 rounded-2xl" />

      {/* Identidad, nivel y experiencia */}
      <div className="relative z-10 wide:col-span-2">
        <div className="flex items-center justify-between gap-2 font-extrabold">
          <div className="flex items-center gap-2 min-w-0">
            <span
              title={pet.name}
              className={`font-pixel text-[clamp(0.8rem,calc(var(--u)*2.9),1.15rem)] truncate ${
                night ? "text-amber-200" : "text-[#1d3322]"
              }`}
            >
              {pet.name}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md text-[clamp(0.7rem,calc(var(--u)*2.1),0.85rem)] shrink-0 ${
                night ? "bg-indigo-400/25 text-indigo-100" : "bg-[#2a4d32]/15 text-[#1d3322]"
              }`}
            >
              {STAGE_LABELS[pet.stage]}
            </span>
          </div>
          <span
            className={`shrink-0 text-[clamp(0.72rem,calc(var(--u)*2.5),1rem)] tabular-nums ${
              night ? "text-cyan-200" : "text-[#1d3322]"
            }`}
          >
            Nivel {pet.level} · {pet.ageDays === 1 ? "1 día" : `${pet.ageDays} días`}
          </span>
        </div>
        {!isEgg && (
          <div
            role="progressbar"
            aria-label={`Experiencia: ${pet.xp} de ${pet.xpForNextLevel} para el siguiente nivel`}
            title={`${pet.xp} de ${pet.xpForNextLevel} XP`}
            aria-valuenow={xpPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className={`mt-1.5 h-1 rounded-full overflow-hidden ${
              night ? "bg-[#0d1024]" : "bg-[#24412b]"
            }`}
          >
            <div
              className="h-full bg-[#ffd43b] transition-[width] duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Escenario principal */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-2 wide:py-1 compact:py-0.5 tiny:py-0">
        {/* Estado: en el flujo para no tapar a la mascota */}
        <div className="min-h-6 tiny:min-h-0 flex justify-center gap-1.5 flex-wrap">
          {offline && <span className={`${pill} bg-[#1f2438] text-white`}>SIN CONEXIÓN</span>}
          {paused && <span className={`${pill} bg-amber-300 text-amber-950`}>EN LA GUARDERÍA</span>}
          {!paused && pet.isSick && (
            <span className={`${pill} bg-[#c4183f] text-white`}>ENFERMO</span>
          )}
          {!paused && asleep && (
            <span className={`${pill} bg-indigo-400/30 text-indigo-100`}>DURMIENDO</span>
          )}
        </div>

        {/* Efecto visual de acción */}
        {effect === "feed_meal" && (
          <div className="absolute left-[4%] top-1/2 -translate-y-1/2 animate-bounce">
            <IconSprite
              name="meal"
              size={56}
              className="w-[clamp(52px,calc(var(--u)*15),112px)] h-[clamp(52px,calc(var(--u)*15),112px)]"
            />
          </div>
        )}
        {effect === "feed_snack" && (
          <div className="absolute left-[4%] top-1/2 -translate-y-1/2 animate-bounce">
            <IconSprite
              name="snack"
              size={56}
              className="w-[clamp(52px,calc(var(--u)*15),112px)] h-[clamp(52px,calc(var(--u)*15),112px)]"
            />
          </div>
        )}
        {effect === "happy" && (
          <div className="absolute right-[5%] top-6 animate-bounce">
            <IconSprite
              name="heart"
              size={44}
              className="w-[clamp(40px,calc(var(--u)*11),80px)] h-[clamp(40px,calc(var(--u)*11),80px)]"
            />
          </div>
        )}
        {effect === "clean" && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="flex gap-8 animate-ping">
              <IconSprite
                name="star"
                size={40}
                className="w-[clamp(36px,calc(var(--u)*10),72px)] h-[clamp(36px,calc(var(--u)*10),72px)]"
              />
              <IconSprite
                name="star"
                size={40}
                className="w-[clamp(36px,calc(var(--u)*10),72px)] h-[clamp(36px,calc(var(--u)*10),72px)]"
              />
            </div>
          </div>
        )}
        {effect === "heal" && (
          <div className="absolute left-[4%] top-1/2 -translate-y-1/2 animate-bounce">
            <IconSprite
              name="medicine"
              size={56}
              className="w-[clamp(52px,calc(var(--u)*15),112px)] h-[clamp(52px,calc(var(--u)*15),112px)]"
            />
          </div>
        )}

        {/* Globo de pensamiento con lo que más necesita */}
        {need && effect === "none" && (
          <div className="absolute right-[4%] top-8 wide:-right-2 wide:top-7 rounded-2xl rounded-bl-none bg-white border-2 border-[#1f2438] p-1.5">
            <IconSprite
              name={need.icon}
              size={42}
              className="w-[clamp(38px,calc(var(--u)*10.5),74px)] h-[clamp(38px,calc(var(--u)*10.5),74px)]"
            />
          </div>
        )}
        {night && !need && (
          <div
            className={`absolute right-8 top-6 font-pixel text-[clamp(0.875rem,calc(var(--u)*3.5),1.5rem)] animate-float-zzz ${
              night ? "text-amber-200" : "text-[#2a4230]"
            }`}
          >
            Zzz
          </div>
        )}

        {/* Sprite principal */}
        <CreatureSprite
          speciesId={pet.speciesId}
          frame={isEgg ? (eggReady ? 1 : 0) : asleep || paused ? 0 : frame}
          mood={displayMood}
          size={118}
          className={`w-[clamp(118px,calc(var(--u)*33),250px)] h-[clamp(118px,calc(var(--u)*33),250px)] wide:w-[clamp(64px,21dvh,190px)] wide:h-[clamp(64px,21dvh,190px)] compact:w-20 compact:h-20 tiny:w-[4.25rem] tiny:h-[4.25rem] ${spriteAnim}`}
          label={isEgg ? species.name : `${pet.name}, ${species.name}, ${moodLabel}`}
        />

        {/* Cacas en el suelo */}
        {!isEgg && pet.poopCount > 0 && (
          <div className="flex items-center justify-center gap-[clamp(0.45rem,calc(var(--u)*1.8),0.9rem)] mt-1">
            {Array.from({ length: pet.poopCount }).map((_, idx) => (
              <IconSprite
                key={idx}
                name="poop"
                size={44}
                className="w-[clamp(40px,calc(var(--u)*11.5),84px)] h-[clamp(40px,calc(var(--u)*11.5),84px)] wide:w-[clamp(28px,8dvh,56px)] wide:h-[clamp(28px,8dvh,56px)] compact:w-9 compact:h-9"
                label="Caca"
              />
            ))}
          </div>
        )}

        {/* Una sola línea de texto: respuesta > necesidad > especie */}
        <div
          role="status"
          className={`w-full min-h-10 compact:min-h-0 tiny:mt-0 wide:min-h-0 mt-1 wide:mt-0 flex items-center justify-center text-center text-[clamp(0.8rem,calc(var(--u)*2.6),1rem)] leading-tight font-extrabold break-words ${
            night ? "text-indigo-100" : "text-[#1d3322]"
          }`}
        >
          {statusMessage ?? need?.text ?? `${species.name} · ${species.title}`}
        </div>
        {error && <ErrorNotice error={error} />}

        {isEgg && !paused && (
          <div className="w-full max-w-[clamp(220px,calc(var(--u)*62),380px)] mt-2 flex flex-col items-center gap-1.5">
            <div role="progressbar" aria-label="Calor del huevo" aria-valuenow={Math.round(pet.eggProgress)} aria-valuemin={0} aria-valuemax={100} className="w-full h-[clamp(0.625rem,calc(var(--u)*2),0.95rem)] rounded-full bg-[#24412b] overflow-hidden">
              <div
                className="h-full bg-[#ff7fa8] transition-all duration-300"
                style={{ width: `${Math.min(100, pet.eggProgress)}%` }}
              />
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={eggReady ? onHatchEgg : onWarmEgg}
              className={`${ctaRing} min-h-11 w-full rounded-xl font-pixel text-[clamp(0.75rem,calc(var(--u)*2.4),0.95rem)] py-[clamp(0.5rem,calc(var(--u)*1.8),0.85rem)] transition active:translate-y-[2px] ${
                eggReady
                  ? "bg-[#ff7fa8] text-[#4a0a28] shadow-[0_4px_0_#c23b6e] active:shadow-[0_2px_0_#c23b6e]"
                  : "bg-[#ffe08a] text-[#4f3205] shadow-[0_4px_0_#c49022] active:shadow-[0_2px_0_#c49022]"
              }`}
            >
              {eggReady
                ? "¡ECLOSIONAR AHORA!"
                : `DAR CALOR (${Math.round(pet.eggProgress)}%)`}
            </button>
          </div>
        )}

        {!isEgg && evoReady && !paused && (
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirmEvolution}
            className={`${night ? ctaRingNight : ctaRing} min-h-11 mt-1 px-[clamp(1rem,calc(var(--u)*3.5),1.75rem)] wide:px-1.5 wide:min-w-28 wide:max-w-full py-[clamp(0.4rem,calc(var(--u)*1.6),0.7rem)] rounded-xl bg-[#ffd43b] text-[#4a3200] shadow-[0_4px_0_#c28e00] active:translate-y-[2px] active:shadow-[0_2px_0_#c28e00] font-pixel text-[clamp(0.75rem,calc(var(--u)*2.5),0.95rem)] transition`}
          >
            ¡EVOLUCIONAR!
          </button>
        )}
      </div>

      {/* Necesidades: barra llena = bien */}
      {!isEgg && (
        <div className="relative z-10 grid grid-cols-2 wide:grid-cols-1 wide:content-center gap-x-[clamp(0.75rem,calc(var(--u)*3),1.5rem)] gap-y-[clamp(0.375rem,calc(var(--u)*1.6),0.8rem)] pt-2 tiny:gap-y-1 tiny:pt-1">
          <StatBar className="col-span-2 wide:col-span-1" label="SALUD" value={pet.health} color="#51cf66" night={night} />
          <StatBar label="SACIEDAD" value={pet.hunger} color="#ff922b" night={night} />
          <StatBar label="FELICIDAD" value={pet.happiness} color="#ff8fb5" night={night} />
          <StatBar label="HIGIENE" value={pet.hygiene} color="#38d9a9" night={night} />
          <StatBar label="ENERGÍA" value={pet.energy} color="#6fc0ff" night={night} />
        </div>
      )}
    </div>
  );
}
