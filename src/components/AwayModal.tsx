"use client";

import { NotebookPen } from "lucide-react";
import type { AwayDTO, AwayStat } from "@/lib/game/away";
import { getNeeds } from "@/lib/game/mood";
import type { PetDTO } from "@/lib/game/types";
import { GameDialog } from "./GameDialog";
import type { CareId } from "./Hud";
import { CreatureSprite, IconSprite } from "./PixelSprite";

const STATS: Array<{ key: AwayStat; label: string; icon: string }> = [
  { key: "health", label: "Salud", icon: "medicine" },
  { key: "hunger", label: "Saciedad", icon: "meal" },
  { key: "happiness", label: "Felicidad", icon: "heart" },
  { key: "hygiene", label: "Higiene", icon: "soap" },
  { key: "energy", label: "Energía", icon: "moon" },
];
const CARE: Record<CareId, string> = { heal: "Curar", meal: "Dar de comer", snack: "Dar un snack", clean: "Limpiar", play: "Jugar", lights: "Echar una siesta" };

const many = (n: number, one: string, more: string) => (n === 1 ? `1 ${one}` : `${n} ${more}`);
function timeAway(minutes: number) {
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return many(hours, "hora", "horas");
  const rest = hours % 24;
  return many(Math.floor(hours / 24), "día", "días") + (rest ? ` y ${many(rest, "hora", "horas")}` : "");
}

/** Lo que ha pasado mientras no estabas y qué necesita ahora. */
export function AwayModal({ pet, away, diary, onCare, onDiary, onClose }: { pet: PetDTO; away: AwayDTO; diary: boolean; onCare: (id: CareId) => void; onDiary: () => void; onClose: () => void }) {
  const needs = getNeeds(pet);
  const story = [
    away.fellSick && "Se ha puesto enferma.",
    away.poops > 0 && `Ha hecho ${many(away.poops, "caca", "cacas")}.`,
    away.sleptHours > 0 && `Ha dormido ${many(away.sleptHours, "hora", "horas")}.`,
    away.laidEgg && "¡Ha puesto un huevo!",
    away.canEvolve && "¡Ya puede evolucionar!",
  ].filter(Boolean);
  const moved = STATS.filter(({ key }) => Math.abs(away.before[key] - away.after[key]) >= 5);

  return (
    <GameDialog title="¡Has vuelto!" subtitle={`${timeAway(away.minutes)} fuera`} maxWidth={440} onClose={onClose}>
      <div className="flex items-center gap-3">
        <CreatureSprite speciesId={pet.speciesId} palette={pet.palette} hat={pet.hat} size={96} className="shrink-0" />
        <div className="min-w-0 flex-1 text-sm font-semibold">
          <p className="font-extrabold">{needs.length ? `${pet.name} te necesita.` : pet.isSleeping ? `${pet.name} está durmiendo.` : `${pet.name} está bien y se alegra de verte.`}</p>
          {story.map((line) => (
            <p key={line as string}>{line}</p>
          ))}
        </div>
      </div>

      {moved.length > 0 && (
        <ul className="row-list mt-3">
          {moved.map(({ key, label, icon }) => (
            <li key={key} className="flex items-center gap-2 py-1 text-sm font-bold">
              <IconSprite name={icon} size={32} className="shrink-0" />
              <span className="flex-1">{label}</span>
              <span className="tabular-nums">
                <span className="sr-only">de </span>
                <span className="font-semibold text-[#454c66]">{away.before[key]}</span>
                <span aria-hidden> → </span>
                <span className="sr-only"> a </span>
                <strong className={`text-base font-extrabold ${away.after[key] < 25 ? "text-[#a30f34]" : ""}`}>{away.after[key]}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-col gap-2">
        {needs.slice(0, 3).map((n, i) => (
          <button key={n.id} type="button" onClick={() => onCare(n.action)} className={i === 0 ? "cta" : "quiet-button"}>
            {CARE[n.action]}
          </button>
        ))}
        {!needs.length && (
          <button type="button" onClick={onClose} className="cta">
            {pet.isSleeping ? "Dejarla dormir" : "¡Hola!"}
          </button>
        )}
        {diary && (
          <button type="button" onClick={onDiary} className="quiet-button flex items-center justify-center gap-2">
            <NotebookPen className="w-5 h-5" strokeWidth={2.2} aria-hidden /> Leer su diario
          </button>
        )}
      </div>
    </GameDialog>
  );
}
