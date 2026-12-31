"use client";

import { BookOpen, CircleHelp, Flower2, House, Map, Settings, type LucideIcon } from "lucide-react";
import { useState, type RefObject } from "react";
import { getNeeds, LOW_STAT } from "@/lib/game/mood";
import { getSpecies, LINEAGE_LABELS, LINEAGE_ORDER, STAGE_LABELS } from "@/lib/game/species";
import type { EggLineageChoice, MemorialEntryDTO, PetDTO } from "@/lib/game/types";
import { CreatureSprite, IconSprite } from "./PixelSprite";

// ── Ficha: quién es y cómo está ───────────────────────────

const VITALS = [
  { key: "health", label: "Salud", icon: "medicine", color: "#22a45d" },
  { key: "hunger", label: "Saciedad", icon: "meal", color: "#f07b1d" },
  { key: "happiness", label: "Felicidad", icon: "heart", color: "#ec4481" },
  { key: "hygiene", label: "Higiene", icon: "soap", color: "#12a5b8" },
  { key: "energy", label: "Energía", icon: "moon", color: "#8a5cf0" },
] as const;

export function PetCard({ pet }: { pet: PetDTO }) {
  const isEgg = pet.stage === "egg";
  const xp = Math.min(100, Math.round((pet.xp / Math.max(1, pet.xpForNextLevel)) * 100));
  return (
    <header className="hud-card">
      <div className="flex items-baseline justify-between gap-3">
        <h1 title={pet.name} className="font-display text-xl leading-tight truncate">
          {pet.name}
        </h1>
        <p className="shrink-0 text-xs font-bold tabular-nums">
          {STAGE_LABELS[pet.stage]} · {pet.ageDays === 1 ? "1 día" : `${pet.ageDays} días`}
        </p>
      </div>
      {!isEgg && (
        <>
          <div className="flex items-center gap-2 mt-1">
            <span className="shrink-0 text-xs font-extrabold tabular-nums">Nivel {pet.level}</span>
            <div
              role="progressbar"
              aria-label={`Experiencia: ${pet.xp} de ${pet.xpForNextLevel} para el siguiente nivel`}
              aria-valuenow={xp}
              aria-valuemin={0}
              aria-valuemax={100}
              className="meter flex-1"
            >
              <span style={{ width: `${xp}%`, background: "#f5b400" }} />
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1.5 mt-2.5 short:mt-1.5">
            {VITALS.map((v) => {
              const value = Math.max(0, Math.min(100, Math.round(pet[v.key])));
              const low = value < LOW_STAT;
              return (
                <div key={v.key} className="min-w-0 text-center">
                  <IconSprite name={v.icon} size={34} className={`h-8 w-8 short:hidden ${low ? "nudge" : ""}`} />
                  <div
                    role="meter"
                    aria-label={v.label}
                    aria-valuenow={value}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="meter"
                  >
                    <span style={{ width: `${value}%`, background: low ? "#d41f4c" : v.color }} />
                  </div>
                  <p className={`mt-1 text-[11px] leading-none font-extrabold ${low ? "vital-low" : ""}`}>
                    {v.label}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </header>
  );
}

// ── Accesos ───────────────────────────────────────────────

export type RailId = "travel" | "bestiary" | "memorial" | "pause" | "settings" | "help";

const RAIL: Array<{ id: RailId; label: string; icon: LucideIcon; side: "left" | "right" }> = [
  { id: "travel", label: "Viajar", icon: Map, side: "left" },
  { id: "bestiary", label: "Bestiario", icon: BookOpen, side: "left" },
  { id: "memorial", label: "Memorial", icon: Flower2, side: "left" },
  { id: "pause", label: "Guardería", icon: House, side: "right" },
  { id: "settings", label: "Ajustes", icon: Settings, side: "right" },
  { id: "help", label: "Ayuda", icon: CircleHelp, side: "right" },
];

export function Rail({ hidden, onOpen }: { hidden: RailId[]; onOpen: (id: RailId) => void }) {
  return (
    <nav aria-label="Menú" className="rail">
      {(["left", "right"] as const).map((side) => (
        <div key={side}>
          {RAIL.filter((r) => r.side === side && !hidden.includes(r.id)).map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => onOpen(id)} className="rail-button">
              <Icon className="w-5 h-5" strokeWidth={2.4} aria-hidden />
              <span>{label}</span>
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}

// ── Globo: la mascota habla ───────────────────────────────

export function Bubble({
  bubbleRef,
  text,
  icon,
  tags,
}: {
  bubbleRef: RefObject<HTMLDivElement | null>;
  text: string | null;
  icon?: string;
  tags: string[];
}) {
  const visible = Boolean(text || tags.length);
  return (
    <div ref={bubbleRef} className="bubble-anchor">
      <div role="status" className={visible ? "bubble" : ""}>
        {tags.map((tag) => (
          <span key={tag} className="bubble-tag">
            {tag}
          </span>
        ))}
        {text && (
          <span className="flex items-center gap-1.5">
            {icon && <IconSprite name={icon} size={30} className="h-7 w-7 shrink-0" />}
            {text}
          </span>
        )}
      </div>
    </div>
  );
}

export function ErrorNotice({ error }: { error: { text: string; retry?: () => void } }) {
  return (
    <div role="alert" className="error-notice">
      <span>{error.text}</span>
      {error.retry && (
        <button type="button" onClick={error.retry} className="shrink-0 min-h-11 px-4 rounded-full bg-[#a30f34] text-white">
          Reintentar
        </button>
      )}
    </div>
  );
}

// ── Cuidados ──────────────────────────────────────────────

export type CareId = "meal" | "snack" | "clean" | "play" | "lights" | "heal";

export function CareDock({ pet, isBusy, onAct }: { pet: PetDTO; isBusy: boolean; onAct: (id: CareId) => void }) {
  const needed = new Set<string>(getNeeds(pet).map((n) => n.action));
  const asleep = pet.isSleeping;
  const items: Array<{ id: CareId; label: string; icon: string; off?: boolean; badge?: string }> = [
    { id: "meal", label: "Comida", icon: "meal", off: asleep },
    { id: "snack", label: "Snack", icon: "snack", off: asleep },
    { id: "play", label: "Jugar", icon: "ball", off: asleep },
    { id: "clean", label: "Limpiar", icon: "soap", badge: pet.poopCount > 0 ? String(pet.poopCount) : undefined },
    { id: "lights", label: pet.lightsOff ? "Despertar" : "Siesta", icon: pet.lightsOff ? "star" : "moon" },
    { id: "heal", label: "Curar", icon: "medicine" },
  ];
  return (
    <div className="dock" aria-label="Cuidados" role="group">
      {items.map((it) => {
        const badge = it.badge ?? (needed.has(it.id) ? "!" : undefined);
        return (
          <button
            key={it.id}
            type="button"
            disabled={it.off || isBusy}
            aria-busy={isBusy || undefined}
            onClick={() => onAct(it.id)}
            data-care={it.id}
            className="dock-button"
          >
            <IconSprite name={it.icon} size={56} className="dock-icon h-14 w-14 short:h-11 short:w-11" />
            <span>{it.label}</span>
            {badge && (
              <span className="dock-badge">
                <span aria-hidden>{badge}</span>
                <span className="sr-only">{it.badge ? `${badge} por limpiar` : "Lo necesita"}</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EggDock({ pet, isBusy, onWarm, onHatch }: { pet: PetDTO; isBusy: boolean; onWarm: () => void; onHatch: () => void }) {
  const pct = Math.min(100, Math.round(pet.eggProgress));
  const ready = pct >= 100;
  return (
    <div className="sheet">
      <div className="flex items-center justify-between text-sm font-extrabold">
        <span>{getSpecies(pet.speciesId).name}</span>
        <span className="tabular-nums">{ready ? "Listo para nacer" : `Calor ${pct}%`}</span>
      </div>
      <div role="progressbar" aria-label="Calor del huevo" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="meter meter-big">
        <span style={{ width: `${pct}%`, background: "#ff6f59" }} />
      </div>
      <button type="button" disabled={isBusy} onClick={ready ? onHatch : onWarm} className="cta">
        {ready ? "Abrir el huevo" : "Dar calor"}
      </button>
    </div>
  );
}

// ── Huevo nuevo ───────────────────────────────────────────

const EGGS: Array<{ id: EggLineageChoice; label: string; sprite: string }> = [
  { id: "random", label: "Sorpresa", sprite: "egg" },
  ...LINEAGE_ORDER.map((id) => ({ id, label: LINEAGE_LABELS[id], sprite: `egg_${id}` })),
];

export function NewEggSheet({
  farewell,
  lineage,
  error,
  onLineage,
  onCreate,
}: {
  farewell: Pick<MemorialEntryDTO, "name" | "deathCause"> | null;
  lineage: EggLineageChoice;
  error: { text: string } | null;
  onLineage: (l: EggLineageChoice) => void;
  onCreate: (name: string, lineage: EggLineageChoice) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    try {
      if (await onCreate(name.trim(), lineage)) setName("");
    } finally {
      setCreating(false);
    }
  }

  return (
    <form onSubmit={submit} className="sheet">
      <div>
        <h1 className="font-display text-xl leading-tight">
          {farewell ? `${farewell.name} nos dejó` : "Elige tu huevo"}
        </h1>
        {farewell && (
          <p className="text-sm font-bold">{farewell.deathCause}. Puedes cuidar un huevo nuevo.</p>
        )}
      </div>
      <fieldset className="grid grid-cols-6 gap-1">
        <legend className="sr-only">Tipo de huevo</legend>
        {EGGS.map((egg) => (
          <label key={egg.id} className="egg-choice" title={egg.label}>
            <input
              type="radio"
              name="lineage"
              value={egg.id}
              checked={lineage === egg.id}
              onChange={() => onLineage(egg.id)}
              className="sr-only"
            />
            <CreatureSprite speciesId={egg.sprite} size={44} className="h-10 w-10 short:h-8 short:w-8" />
            <span>{egg.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-2 short:flex-row">
        <label className="flex-1">
          <span className="sr-only">Nombre de tu mascota</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="Ponle un nombre"
            autoComplete="off"
            className="name-field"
          />
        </label>
        <button type="submit" disabled={!name.trim() || creating} className="cta short:flex-1">
          {creating ? "Preparando el nido..." : "Empezar"}
        </button>
      </div>
      {error && <ErrorNotice error={error} />}
    </form>
  );
}
