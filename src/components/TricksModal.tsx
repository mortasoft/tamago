"use client";

import { Check, Mic, Smartphone, type LucideIcon } from "lucide-react";
import { talentFor, TRICK_GOAL, TRICKS, type Talent, type TrickBook, type TrickId } from "@/lib/game/tricks";
import type { PetDTO } from "@/lib/game/types";
import { GameDialog } from "./GameDialog";
import type { Sense, useSenses } from "./useSenses";

const TALENT_TEXT: Record<Talent, string> = {
  easy: "Se le da de maravilla.",
  normal: "Lo aprenderá con práctica.",
  hard: "Le cuesta un poco más.",
};

const SENSES: Array<{ id: Sense; label: string; text: string; icon: LucideIcon }> = [
  { id: "voice", label: "Escuchar tu voz", text: "Háblale, cántale o da dos palmadas. El sonido no se graba ni sale de tu dispositivo.", icon: Mic },
  { id: "motion", label: "Sentir el movimiento", text: "Inclina el móvil, mécelo o agítalo.", icon: Smartphone },
];

export function TricksModal({
  pet,
  book,
  busy,
  senses,
  onTrick,
  onClose,
}: {
  pet: PetDTO;
  book: TrickBook;
  busy: boolean;
  senses: ReturnType<typeof useSenses>;
  onTrick: (id: TrickId) => void;
  onClose: () => void;
}) {
  const reason = pet.isSleeping ? "Está dormida: despiértala para practicar." : pet.isSick ? "Está enferma: cúrala antes de practicar." : null;
  return (
    <GameDialog title="Trucos" subtitle={`Lo que ${pet.name} sabe hacer`} onClose={onClose}>
      {reason && <p className="pb-2 text-sm font-bold">{reason}</p>}
      <ul className="row-list">
        {TRICKS.map((trick) => {
          const points = book[trick.id] ?? 0;
          const known = points >= TRICK_GOAL;
          return (
            <li key={trick.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-display text-base">
                  {trick.name}
                  {known && <Check className="w-5 h-5 text-[#147a43]" strokeWidth={3} aria-label="Aprendido" />}
                </p>
                <p className="text-sm font-semibold">
                  {trick.text}
                  {/* Con el carácter por descubrir, el talento sería una pista demasiado clara. */}
                  {!known && pet.trait && ` ${TALENT_TEXT[talentFor(pet.trait, trick.id)]}`}
                </p>
                {!known && (
                  <div role="progressbar" aria-label={`Práctica de ${trick.name}`} aria-valuenow={points} aria-valuemin={0} aria-valuemax={TRICK_GOAL} className="meter mt-1.5">
                    <span style={{ width: `${(points / TRICK_GOAL) * 100}%`, background: "#8a5cf0" }} />
                  </div>
                )}
              </div>
              <button type="button" data-silent disabled={busy || reason !== null} onClick={() => onTrick(trick.id)} aria-label={`${known ? "Pedir" : "Practicar"}: ${trick.name}`} className="claim-button">
                {known ? "Pedir" : "Practicar"}
              </button>
            </li>
          );
        })}
      </ul>

      <h3 className="section-title">Sin botones</h3>
      <ul className="row-list">
        {SENSES.map(({ id, label, text, icon: Icon }) => (
          <li key={id} className="py-2">
            <div className="flex items-center gap-3">
              <Icon className="w-5 h-5 shrink-0" strokeWidth={2.4} aria-hidden />
              <div className="min-w-0 flex-1">
                <p id={`sense-${id}`} className="text-sm font-extrabold">{label}</p>
                <p className="text-sm font-semibold">{text}</p>
              </div>
              <button type="button" role="switch" aria-checked={senses[id]} aria-labelledby={`sense-${id}`} onClick={() => senses.toggle(id)} className="min-h-11 flex items-center shrink-0">
                <span className={`w-14 h-8 rounded-full p-1 flex transition-colors ${senses[id] ? "bg-emerald-700 justify-end" : "bg-[#5a6280] justify-start"}`}>
                  <span className="w-6 h-6 rounded-full bg-white" />
                </span>
              </button>
            </div>
            <p role="status" className="text-sm font-bold text-[#a30f34] empty:hidden">
              {senses.problem?.sense === id ? senses.problem.text : null}
            </p>
          </li>
        ))}
      </ul>
    </GameDialog>
  );
}
