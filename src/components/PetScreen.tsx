"use client";

import { useEffect, useState } from "react";
import { getSpecies, STAGE_LABELS } from "@/lib/game/species";
import type { MemorialEntryDTO, PetDTO } from "@/lib/game/types";
import { CreatureSprite, IconSprite } from "./PixelSprite";

interface PetScreenProps {
  pet: PetDTO | null;
  latestMemorial: MemorialEntryDTO | null;
  effect: "none" | "feed_meal" | "feed_snack" | "clean" | "heal" | "happy";
  statusMessage: string | null;
  isBusy: boolean;
  onCreateEgg: (name: string) => Promise<void>;
  onWarmEgg: () => void;
  onHatchEgg: () => void;
  onConfirmEvolution: () => void;
  onOpenMemorial: () => void;
}

function StatBar({
  label,
  value,
  color,
  night,
}: {
  label: string;
  value: number;
  color: string;
  night: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const low = pct < 25;
  return (
    <div className="flex flex-col gap-[clamp(0.125rem,0.5cqw,0.25rem)]">
      <div
        className={`flex justify-between text-[clamp(0.65rem,2.4cqw,0.95rem)] font-extrabold leading-none ${
          night ? "text-indigo-100" : "text-[#26402b]"
        }`}
      >
        <span>{label}</span>
        <span className={low ? "text-rose-500 animate-pulse" : ""}>{pct}%</span>
      </div>
      <div
        className={`h-[clamp(0.5rem,1.7cqw,0.85rem)] rounded-full overflow-hidden border ${
          night
            ? "bg-[#12162e] border-indigo-400/40"
            : "bg-[#b4d6b0] border-[#4b7548]/40"
        }`}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: low ? "#ff4d6d" : color,
          }}
        />
      </div>
    </div>
  );
}

export function PetScreen({
  pet,
  latestMemorial,
  effect,
  statusMessage,
  isBusy,
  onCreateEgg,
  onWarmEgg,
  onHatchEgg,
  onConfirmEvolution,
  onOpenMemorial,
}: PetScreenProps) {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [eggName, setEggName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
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
      await onCreateEgg(eggName.trim());
      setEggName("");
    } finally {
      setCreating(false);
    }
  }

  // Sin mascota activa → incubar nuevo huevo (o mostrar último memorial)
  if (!pet || pet.status === "dead") {
    const deadPet = pet?.status === "dead" ? pet : null;
    return (
      <div className="lcd-screen rounded-2xl p-[clamp(1rem,3.6cqw,1.75rem)] min-h-[clamp(300px,76cqw,600px)] flex flex-col items-center justify-between text-center overflow-hidden">
        <div className="lcd-scanlines absolute inset-0 rounded-2xl" />
        <div className="relative z-10 w-full flex flex-col items-center gap-[clamp(0.5rem,2cqw,1rem)]">
          {deadPet || latestMemorial ? (
            <div className="w-full rounded-xl bg-white/55 border border-[#4b7548]/30 p-2.5 flex items-center gap-3 text-left">
              <IconSprite name="grave" size={34} label="Memorial" />
              <div className="min-w-0 flex-1">
                <p className="font-pixel text-[10px] text-[#2a3b2e] truncate">
                  {deadPet ? `${deadPet.name} nos dejó` : `${latestMemorial!.name} en Memorial`}
                </p>
                <p className="text-[11px] font-bold text-[#3f5945] truncate">
                  {deadPet
                    ? deadPet.deathCause ?? "Descuido prolongado"
                    : latestMemorial!.deathCause}
                </p>
                <button
                  type="button"
                  onClick={onOpenMemorial}
                  className="text-[10px] font-extrabold underline text-[#1f5c4d] mt-0.5"
                >
                  Ver Memorial completo
                </button>
              </div>
            </div>
          ) : (
            <p className="font-pixel text-[11px] text-[#2a4230]">
              ¡INCUBA TU HUEVO!
            </p>
          )}

          <div className="animate-egg-wobble my-1">
            <CreatureSprite
              speciesId="egg"
              frame={0}
              size={96}
              className="w-[clamp(96px,28cqw,210px)] h-[clamp(96px,28cqw,210px)]"
              label="Nuevo huevo"
            />
          </div>

          <form onSubmit={handleSubmitEgg} className="w-full flex flex-col gap-[clamp(0.5rem,2cqw,0.85rem)]">
            <label className="text-[clamp(0.7rem,2.6cqw,0.95rem)] font-extrabold text-[#2a4230]">
              Elige un nombre para tu mascota
            </label>
            <input
              type="text"
              value={eggName}
              onChange={(e) => setEggName(e.target.value)}
              maxLength={40}
              placeholder="Ej. Mochi, Chispita, Kiwi..."
              className="w-full rounded-xl border-2 border-[#4b7548]/40 bg-white/90 px-3 py-[clamp(0.5rem,1.8cqw,0.85rem)] text-center text-[clamp(0.875rem,3cqw,1.1rem)] font-bold text-[#1f2438] focus:outline-none focus:border-[#2a8c6c]"
            />
            <button
              type="submit"
              disabled={!eggName.trim() || creating}
              className="w-full rounded-xl bg-[#2a8c6c] hover:bg-[#22755a] text-white font-pixel text-[clamp(0.75rem,2.8cqw,1rem)] py-[clamp(0.625rem,2.2cqw,0.95rem)] shadow-[0_4px_0_#1b5e48] active:translate-y-[2px] active:shadow-[0_2px_0_#1b5e48] transition disabled:opacity-50"
            >
              {creating ? "PREPARANDO..." : "COMENZAR AVENTURA"}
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
  const xpPct = Math.min(100, Math.round((pet.xp / Math.max(1, pet.xpForNextLevel)) * 100));

  const spriteAnim = evoReady
    ? "animate-evo-flash"
    : effect === "happy"
      ? "animate-pet-happy"
      : isEgg
        ? "animate-egg-wobble"
        : night
          ? "opacity-90"
          : "animate-pet-bob";

  return (
    <div
      className={`${
        night ? "lcd-screen-night" : "lcd-screen"
      } rounded-2xl p-[clamp(0.75rem,3.2cqw,1.5rem)] min-h-[clamp(310px,78cqw,620px)] flex flex-col justify-between overflow-hidden relative transition-colors duration-500`}
    >
      <div className="lcd-scanlines absolute inset-0 rounded-2xl" />

      {/* Header dentro de la pantalla LCD */}
      <div className="relative z-10 flex items-center justify-between gap-2 font-extrabold">
        <div className="flex items-center gap-[clamp(0.375rem,1.5cqw,0.75rem)] min-w-0">
          <span
            className={`font-pixel text-[clamp(0.7rem,2.9cqw,1.15rem)] truncate ${
              night ? "text-amber-200" : "text-[#1d3322]"
            }`}
          >
            {pet.name}
          </span>
          <span
            className={`px-[clamp(0.375rem,1.5cqw,0.65rem)] py-0.5 rounded-md text-[clamp(0.55rem,2.1cqw,0.85rem)] font-extrabold shrink-0 ${
              night
                ? "bg-indigo-400/25 text-indigo-100"
                : "bg-[#2a4d32]/15 text-[#1f3b26]"
            }`}
          >
            {STAGE_LABELS[pet.stage]}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 shrink-0 font-pixel text-[clamp(0.65rem,2.5cqw,1rem)] ${
            night ? "text-cyan-200" : "text-[#22422a]"
          }`}
        >
          <span>NV {pet.level}</span>
          <span>·</span>
          <span>{pet.ageDays}D</span>
        </div>
      </div>

      {/* Escenario principal */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-2">
        {/* Alertas superiores */}
        <div className="absolute top-0 left-0 right-0 flex justify-center gap-1.5 flex-wrap">
          {paused && (
            <span className="px-2 py-0.5 rounded-full bg-amber-300 text-amber-950 font-pixel text-[9px] border border-amber-700/30">
              GUARDERÍA · PAUSADO
            </span>
          )}
          {!paused && pet.isSick && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-pixel text-[9px] animate-pulse">
              ¡ENFERMO!
            </span>
          )}
          {!paused && night && (
            <span className="px-2 py-0.5 rounded-full bg-indigo-400/30 text-indigo-100 font-pixel text-[9px]">
              DURMIENDO
            </span>
          )}
        </div>

        {/* Efecto visual de acción */}
        {effect === "feed_meal" && (
          <div className="absolute left-5 top-1/2 -translate-y-1/2 animate-bounce">
            <IconSprite
              name="meal"
              size={30}
              className="w-[clamp(30px,8cqw,56px)] h-[clamp(30px,8cqw,56px)]"
            />
          </div>
        )}
        {effect === "feed_snack" && (
          <div className="absolute left-5 top-1/2 -translate-y-1/2 animate-bounce">
            <IconSprite
              name="snack"
              size={30}
              className="w-[clamp(30px,8cqw,56px)] h-[clamp(30px,8cqw,56px)]"
            />
          </div>
        )}
        {effect === "happy" && (
          <div className="absolute right-5 top-6 animate-bounce">
            <IconSprite
              name="heart"
              size={26}
              className="w-[clamp(26px,7cqw,48px)] h-[clamp(26px,7cqw,48px)]"
            />
          </div>
        )}
        {effect === "clean" && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="flex gap-8 animate-ping">
              <IconSprite
                name="star"
                size={22}
                className="w-[clamp(22px,6cqw,42px)] h-[clamp(22px,6cqw,42px)]"
              />
              <IconSprite
                name="star"
                size={22}
                className="w-[clamp(22px,6cqw,42px)] h-[clamp(22px,6cqw,42px)]"
              />
            </div>
          </div>
        )}
        {night && (
          <div
            className={`absolute right-8 top-6 font-pixel text-[clamp(0.875rem,3.5cqw,1.5rem)] animate-float-zzz ${
              night ? "text-amber-200" : "text-[#2a4230]"
            }`}
          >
            Zzz
          </div>
        )}

        {/* Sprite principal */}
        <button
          type="button"
          onClick={() => {
            if (isEgg && !eggReady) onWarmEgg();
            else if (eggReady) onHatchEgg();
            else if (evoReady) onConfirmEvolution();
          }}
          className="focus:outline-none cursor-pointer transition-transform active:scale-95"
          aria-label={isEgg ? "Tocar huevo" : species.name}
        >
          <CreatureSprite
            speciesId={isEgg ? "egg" : pet.speciesId}
            frame={isEgg ? (eggReady ? 1 : 0) : night ? 0 : frame}
            size={118}
            className={`w-[clamp(118px,33cqw,250px)] h-[clamp(118px,33cqw,250px)] ${spriteAnim}`}
            label={species.name}
          />
        </button>

        {/* Cacas en el suelo */}
        {!isEgg && pet.poopCount > 0 && (
          <div className="flex items-center justify-center gap-[clamp(0.375rem,1.5cqw,0.75rem)] mt-1">
            {Array.from({ length: pet.poopCount }).map((_, idx) => (
              <IconSprite
                key={idx}
                name="poop"
                size={22}
                className="w-[clamp(22px,6cqw,42px)] h-[clamp(22px,6cqw,42px)]"
                label="Caca"
              />
            ))}
          </div>
        )}

        {/* Nombre de especie y CTA contextual */}
        <p
          className={`text-[clamp(0.65rem,2.4cqw,0.95rem)] font-bold mt-[clamp(0.25rem,1cqw,0.6rem)] ${
            night ? "text-indigo-200/90" : "text-[#2f4f36]"
          }`}
        >
          {species.name} · {species.title}
        </p>

        {isEgg && !paused && (
          <div className="w-full max-w-[clamp(220px,62cqw,380px)] mt-2 flex flex-col items-center gap-1.5">
            <div className="w-full h-[clamp(0.625rem,2cqw,0.95rem)] rounded-full bg-[#b4d6b0] border border-[#4b7548]/40 overflow-hidden">
              <div
                className="h-full bg-[#ff7fa8] transition-all duration-300"
                style={{ width: `${Math.min(100, pet.eggProgress)}%` }}
              />
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={eggReady ? onHatchEgg : onWarmEgg}
              className={`w-full rounded-xl font-pixel text-[clamp(0.65rem,2.4cqw,0.95rem)] py-[clamp(0.5rem,1.8cqw,0.85rem)] transition active:translate-y-[2px] ${
                eggReady
                  ? "bg-[#ff7fa8] text-white shadow-[0_4px_0_#c23b6e] active:shadow-[0_2px_0_#c23b6e] animate-pulse"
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
            className="mt-2 px-[clamp(1rem,3.5cqw,1.75rem)] py-[clamp(0.4rem,1.6cqw,0.7rem)] rounded-xl bg-[#ffd43b] text-[#4a3200] shadow-[0_4px_0_#c28e00] active:translate-y-[2px] active:shadow-[0_2px_0_#c28e00] font-pixel text-[clamp(0.65rem,2.5cqw,0.95rem)] animate-bounce transition"
          >
            ¡EVOLUCIONAR!
          </button>
        )}

        {statusMessage && (
          <p
            className={`mt-1.5 text-[clamp(0.65rem,2.3cqw,0.9rem)] font-extrabold px-2.5 py-1 rounded-lg max-w-full text-center ${
              night
                ? "bg-white/15 text-amber-100"
                : "bg-white/65 text-[#1f3b26]"
            }`}
          >
            {statusMessage}
          </p>
        )}
      </div>

      {/* Indicadores compactos */}
      {!isEgg && (
        <div className="relative z-10 grid grid-cols-2 gap-x-[clamp(0.75rem,3cqw,1.5rem)] gap-y-[clamp(0.375rem,1.6cqw,0.8rem)] pt-[clamp(0.5rem,2cqw,1rem)] border-t border-current/15">
          <StatBar label="HAMBRE" value={pet.hunger} color="#ff922b" night={night} />
          <StatBar label="FELIZ" value={pet.happiness} color="#ff6b9d" night={night} />
          <StatBar label="HIGIENE" value={pet.hygiene} color="#38d9a9" night={night} />
          <StatBar label="ENERGÍA" value={pet.energy} color="#4dabf7" night={night} />
          <StatBar label="SALUD" value={pet.health} color="#51cf66" night={night} />
          <StatBar label={`XP (${pet.xp}/${pet.xpForNextLevel})`} value={xpPct} color="#ffd43b" night={night} />
        </div>
      )}
    </div>
  );
}
