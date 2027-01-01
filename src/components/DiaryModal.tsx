"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { STAGE_LABELS } from "@/lib/game/species";
import type { DiaryEntryDTO } from "@/lib/game/types";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";
import { CreatureSprite } from "./PixelSprite";

const DAY = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dayLabel = (day: string) => {
  const text = DAY.format(new Date(`${day}T12:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** El cuaderno donde cada mascota cuenta su día. */
export function DiaryModal({ onRead, onClose }: { onRead: () => void; onClose: () => void }) {
  const { data, status, reload } = useRemote<{ entries: DiaryEntryDTO[] }>("/api/diary");
  const [index, setIndex] = useState(0);
  const entries = data?.entries ?? [];
  const page = entries[index];
  const marked = useRef(false);

  useEffect(() => {
    if (marked.current || !entries.some((e) => e.unread)) return;
    marked.current = true;
    void fetch("/api/diary", { method: "POST" })
      .then((res) => res.ok && onRead())
      .catch(() => {});
  }, [entries, onRead]);

  return (
    <GameDialog title={page ? `El diario de ${page.petName}` : "Diario"} maxWidth={460} onClose={onClose}>
      {status === "loading" && !data && (
        <p role="status" className="py-10 text-center text-sm font-bold">
          Abriendo el cuaderno...
        </p>
      )}
      {status === "error" && <LoadError message="No se pudo abrir el diario. Revisa tu conexión." onRetry={() => void reload()} />}
      {status === "ready" && !page && (
        <p className="py-8 text-center text-sm font-bold">
          Aún no hay ninguna página. Esta noche, tu mascota escribirá lo que hayáis hecho hoy.
        </p>
      )}
      {page && (
        <>
          <article key={`${page.petId}:${page.day}`} className="diary-page" data-stage={page.stage} aria-live="polite">
            <header className="flex items-center gap-3">
              <CreatureSprite speciesId={page.speciesId} palette={page.palette} size={64} className="shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-base leading-tight">{dayLabel(page.day)}</h3>
                <p className="text-sm font-semibold">{STAGE_LABELS[page.stage]}</p>
              </div>
            </header>
            <div className="diary-lines">
              {page.text.split("\n").map((line, i) => (
                <p key={i} style={{ animationDelay: `${0.25 + i * 0.45}s` }}>
                  {line}
                </p>
              ))}
            </div>
          </article>
          {entries.length > 1 && (
            <nav className="flex items-center justify-between gap-3 mt-3" aria-label="Páginas del diario">
              <button type="button" disabled={index >= entries.length - 1} onClick={() => setIndex(index + 1)} className="quiet-button diary-turn">
                <ChevronLeft className="w-4 h-4" aria-hidden />
                Anterior
              </button>
              <span className="text-sm font-bold tabular-nums">
                {entries.length - index} de {entries.length}
              </span>
              <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className="quiet-button diary-turn">
                Siguiente
                <ChevronRight className="w-4 h-4" aria-hidden />
              </button>
            </nav>
          )}
        </>
      )}
    </GameDialog>
  );
}
