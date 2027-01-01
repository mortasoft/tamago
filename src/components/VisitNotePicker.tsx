"use client";

import { VISIT_NOTES } from "@/lib/game/visit-notes";
import { GameDialog } from "./GameDialog";

/** Mensajes cerrados para dejar en el buzón de una isla. */
export function VisitNotePicker({ hostName, busy, onPick, onClose }: { hostName: string; busy: boolean; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <GameDialog title="Dejar un mensaje" subtitle={`Para el buzón de ${hostName}`} maxWidth={420} onClose={onClose}>
      <ul className="row-list">
        {VISIT_NOTES.map((n) => (
          <li key={n.id}>
            <button type="button" disabled={busy} onClick={() => onPick(n.id)} className="row-button text-sm font-extrabold">
              {n.text}
            </button>
          </li>
        ))}
      </ul>
    </GameDialog>
  );
}
