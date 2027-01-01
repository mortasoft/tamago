"use client";

import { useState } from "react";
import { getSpecies } from "@/lib/game/species";
import type { AlbumEntryDTO } from "@/lib/game/types";
import type { IslandId } from "@/lib/world/island-list";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";
import { Notice } from "./game-ui";
import { CreatureSprite, IslandPortrait } from "./PixelSprite";

const DATE = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric" });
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
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const photos = data?.entries.filter((e) => e.hasImage) ?? [];
  const postcards = data?.entries.filter((e) => e.kind === "postal" && e.island) ?? [];
  const moments = data?.entries.filter((e) => !e.hasImage && e.kind !== "postal") ?? [];

  async function remove(id: string) {
    const res = await fetch(`/api/album/${id}`, { method: "DELETE" }).catch(() => null);
    setDeleting(null);
    if (!res?.ok) return setNotice({ ok: false, message: "No se pudo borrar la foto. Inténtalo de nuevo." });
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
          <h3 className="section-title">Fotos</h3>
          {photos.length === 0 ? (
            <p className="text-sm font-semibold">Todavía no hay fotos. Pulsa Foto en la isla para hacer la primera.</p>
          ) : (
            <ul className="photo-grid">
              {photos.map((p) => (
                <li key={p.id}>
                  <a href={`/api/album/${p.id}`} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/album/${p.id}`} alt={`${MOMENTS.foto(p)}, ${DATE.format(new Date(p.createdAt))}`} loading="lazy" />
                  </a>
                  <p className="text-xs font-bold truncate">
                    {p.petName} · {DATE.format(new Date(p.createdAt))}
                  </p>
                  <div className="flex gap-1">
                    {deleting === p.id ? (
                      <>
                        <button type="button" onClick={() => void remove(p.id)} className="text-button text-[#a30f34]">
                          Sí, borrar
                        </button>
                        <button type="button" onClick={() => setDeleting(null)} className="text-button">
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        <a href={`/api/album/${p.id}`} download={`${p.petName}.jpg`} className="text-button">
                          Descargar
                        </a>
                        <button type="button" onClick={() => setDeleting(p.id)} className="text-button">
                          Borrar
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {postcards.length > 0 && (
            <>
              <h3 className="section-title">Postales</h3>
              <ul className="postcards">
                {postcards.map((p) => (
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
            </>
          )}

          <h3 className="section-title">Momentos</h3>
          {moments.length === 0 ? (
            <p className="text-sm font-semibold">Aquí se apuntan solos los nacimientos, evoluciones, huevos y graduaciones.</p>
          ) : (
            <ul className="row-list">
              {moments.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-2">
                  <CreatureSprite speciesId={m.speciesId} palette={m.palette} hat={m.kind === "graduar" ? "birrete" : null} size={52} className="shrink-0" />
                  <p className="min-w-0 flex-1 text-sm font-bold break-words">{MOMENTS[m.kind](m)}</p>
                  <p className="shrink-0 text-sm font-semibold">{DATE.format(new Date(m.createdAt))}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </GameDialog>
  );
}
