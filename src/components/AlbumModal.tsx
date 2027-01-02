"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getSpecies } from "@/lib/game/species";
import type { AlbumEntryDTO } from "@/lib/game/types";
import type { IslandId } from "@/lib/world/island-list";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";
import { Notice, Pager, Tabs, usePages } from "./game-ui";
import { CreatureSprite, IslandPortrait } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
const TIMESTAMP = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const MOMENTS: Record<AlbumEntryDTO["kind"], (e: AlbumEntryDTO) => string> = {
  nacer: (e) => `Nació ${e.petName}`,
  evolucionar: (e) => `${e.petName} evolucionó a ${getSpecies(e.speciesId).name}`,
  huevo: (e) => `${e.petName} puso un huevo`,
  graduar: (e) => `${e.petName} se graduó`,
  foto: (e) => `Foto de ${e.petName}`,
  postal: (e) => `Postal de ${e.petName}`,
};

/** Lo que escribe por detrás de la postal. */
const GREETINGS: Partial<Record<IslandId, string>> = {
  pradera: "Aquí todo huele a hierba recién cortada.",
  playa: "Tengo arena hasta en el birrete.",
  bosque: "De noche las setas se encienden solas.",
  nieve: "He hecho un muñeco que se parece a ti.",
  luna: "Desde aquí se ve vuestra isla. Os saludo.",
};

export function AlbumModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<{ entries: AlbumEntryDTO[]; maxPhotos: number }>("/api/album");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const photos = data?.entries.filter((e) => e.hasImage) ?? [];
  const postcards = data?.entries.filter((e) => e.kind === "postal" && e.island) ?? [];
  const moments = data?.entries.filter((e) => !e.hasImage && e.kind !== "postal") ?? [];
  const [tab, setTab] = useState<"photos" | "postcards" | "moments">("photos");
  const photoPages = usePages(photos, 6);
  const postcardPages = usePages(postcards, 4);
  const momentPages = usePages(moments, 6);
  const viewingIndex = viewingId ? photos.findIndex((p) => p.id === viewingId) : -1;
  const viewing = viewingIndex >= 0 ? photos[viewingIndex] : null;

  useEffect(() => {
    if (!viewing || photos.length < 2) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setViewingId(photos[(viewingIndex - 1 + photos.length) % photos.length].id);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setViewingId(photos[(viewingIndex + 1) % photos.length].id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photos, viewing, viewingIndex]);

  async function remove(id: string) {
    const res = await fetch(`/api/album/${id}`, { method: "DELETE" }).catch(() => null);
    setDeleting(null);
    if (!res?.ok) return setNotice({ ok: false, message: "No se pudo borrar la foto. Inténtalo de nuevo." });
    if (viewingId === id) setViewingId(null);
    setNotice({ ok: true, message: "Foto borrada." });
    void reload();
  }

  return (
    <GameDialog title="Álbum" subtitle={data ? `${photos.length} de ${data.maxPhotos} fotos` : undefined} maxWidth={720} onClose={onClose}>
      <Notice value={notice} />
      {status === "loading" && !data && (
        <p role="status" className="py-10 text-center text-sm font-bold">
          Cargando álbum...
        </p>
      )}
      {status === "error" && <LoadError message="No se pudo cargar el álbum. Revisa tu conexión." onRetry={() => void reload()} />}
      {data && status !== "error" && (
        <>
          <Tabs
            label="Sección"
            value={tab}
            onChange={(id) => {
              setTab(id);
              setNotice(null);
            }}
            tabs={[
              { id: "photos", label: `Fotos ${photos.length}` },
              { id: "postcards", label: `Postales ${postcards.length}` },
              { id: "moments", label: `Momentos ${moments.length}` },
            ]}
          />
          <div className="mt-3">
            {tab === "photos" &&
              (photos.length === 0 ? (
                <p className="py-6 text-center text-sm font-semibold">Todavía no hay fotos. Pulsa Foto en la isla para hacer la primera.</p>
              ) : (
                <>
                  <ul className="photo-grid">
                    {photoPages.items.map((p) => (
                      <li key={p.id} className="min-w-0">
                        <button type="button" onClick={() => setViewingId(p.id)} className="photo-thumb" aria-label={`Ver foto de ${p.petName}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/album/${p.id}`} alt={`${MOMENTS.foto(p)}, ${DATE.format(new Date(p.createdAt))}`} loading="lazy" />
                        </button>
                        <p className="mt-1 text-xs font-bold truncate">{p.petName}</p>
                        <p className="text-xs font-semibold truncate">{DATE.format(new Date(p.createdAt))}</p>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-center text-sm font-semibold">Toca una foto para verla, descargarla o borrarla.</p>
                  <Pager {...photoPages} onPage={photoPages.setPage} label="Páginas de fotos" className="mt-2" />
                </>
              ))}
            {tab === "postcards" &&
              (postcards.length === 0 ? (
                <p className="py-6 text-center text-sm font-semibold">Aquí llegan las postales de las graduadas que mandes de expedición.</p>
              ) : (
                <>
                  <ul className="postcards">
                    {postcardPages.items.map((p) => (
                      <li key={p.id} className="postcard" data-island={p.island}>
                        <div className="postcard-view">
                          <IslandPortrait id={p.island!} className="w-full h-full" />
                          <CreatureSprite speciesId={p.speciesId} palette={p.palette} hat="birrete" size={72} className="postcard-pet" />
                        </div>
                        <div className="postcard-text">
                          <p>{GREETINGS[p.island!]}</p>
                          <p className="font-extrabold">
                            {p.petName} · {DATE.format(new Date(p.createdAt))}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <Pager {...postcardPages} onPage={postcardPages.setPage} label="Páginas de postales" className="mt-3" />
                </>
              ))}
            {tab === "moments" && (
              <>
              {moments.length === 0 ? (
                <p className="text-sm font-semibold">Aquí se apuntan solos los nacimientos, evoluciones, huevos y graduaciones.</p>
              ) : (
                <ul className="row-list">
                  {momentPages.items.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2">
                      <CreatureSprite speciesId={m.speciesId} palette={m.palette} hat={m.kind === "graduar" ? "birrete" : null} size={52} className="shrink-0" />
                      <p className="min-w-0 flex-1 text-sm font-bold break-words">{MOMENTS[m.kind](m)}</p>
                      <time dateTime={m.createdAt} className="shrink-0 text-xs sm:text-sm font-semibold tabular-nums">
                        {TIMESTAMP.format(new Date(m.createdAt))}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
                <Pager {...momentPages} onPage={momentPages.setPage} label="Páginas de momentos" className="mt-2" />
              </>
            )}
          </div>
        </>
      )}
      {viewing && (
        <GameDialog
          title={MOMENTS.foto(viewing)}
          subtitle={TIMESTAMP.format(new Date(viewing.createdAt))}
          maxWidth={640}
          onClose={() => setViewingId(null)}
        >
          <div className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/album/${viewing.id}`}
              alt={`${MOMENTS.foto(viewing)}, ${TIMESTAMP.format(new Date(viewing.createdAt))}`}
              className="w-full max-h-[62dvh] object-contain rounded-2xl bg-[#1f2438]/10"
            />
            {photos.length > 1 && (
              <div className="flex items-center justify-between gap-3 w-full">
                <button
                  type="button"
                  onClick={() => setViewingId(photos[(viewingIndex - 1 + photos.length) % photos.length].id)}
                  className="quiet-button inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden />
                  Anterior
                </button>
                <span className="text-sm font-bold tabular-nums">
                  {viewingIndex + 1} de {photos.length}
                </span>
                <button
                  type="button"
                  onClick={() => setViewingId(photos[(viewingIndex + 1) % photos.length].id)}
                  className="quiet-button inline-flex items-center gap-1"
                >
                  Siguiente
                  <ChevronRight className="w-4 h-4" aria-hidden />
                </button>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 w-full">
              {deleting === viewing.id ? (
                <>
                  <button type="button" onClick={() => void remove(viewing.id)} className="text-button text-[#a30f34]">
                    Sí, borrar
                  </button>
                  <button type="button" onClick={() => setDeleting(null)} className="text-button">
                    No
                  </button>
                </>
              ) : (
                <>
                  <a href={`/api/album/${viewing.id}`} download={`${viewing.petName}.jpg`} className="text-button">
                    Descargar
                  </a>
                  <button type="button" onClick={() => setDeleting(viewing.id)} className="text-button">
                    Borrar
                  </button>
                </>
              )}
            </div>
          </div>
        </GameDialog>
      )}
    </GameDialog>
  );
}
