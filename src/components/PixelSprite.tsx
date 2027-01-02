"use client";

import type { LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { getCreatureSprite, ICON_SPRITES, type PixelMatrix } from "@/lib/game/sprites";
import type { PaletteId } from "@/lib/game/personality";
import type { SnapshotKey } from "@/lib/world/snapshots";

/** Dibujo plano de reserva para navegadores sin WebGL. */
function FlatSprite({ matrix, palette }: { matrix: PixelMatrix; palette: Record<string, string> }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-full h-full">
      {matrix.flatMap((row, y) =>
        [...row].map((ch, x) =>
          palette[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={palette[ch]} /> : null
        )
      )}
    </svg>
  );
}

function useSnapshot(key: SnapshotKey) {
  const [shot, setShot] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    let alive = true;
    const request = () => import("@/lib/world/snapshots").then((m) => m.getSnapshot(key));
    request()
      .catch(request)
      .then((url) => alive && setShot({ key, url }))
      .catch(() => alive && setShot({ key, url: null }));
    return () => {
      alive = false;
    };
  }, [key]);
  return shot;
}

function Portrait({
  snapshot,
  fallback,
  size,
  silhouette = false,
  className = "",
  label,
  spare = null,
}: {
  snapshot: SnapshotKey;
  fallback?: { matrix: PixelMatrix; palette: Record<string, string> };
  size: number;
  silhouette?: boolean;
  className?: string;
  label?: string;
  /** Otra reserva, si no hay dibujo plano. */
  spare?: ReactNode;
}) {
  const shot = useSnapshot(snapshot);
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block select-none ${className}`}
      style={{
        ...(/(^|\s)[wh]-/.test(className) ? null : { width: size, height: size }),
        filter: silhouette ? "brightness(0) opacity(0.32)" : undefined,
      }}
    >
      {shot?.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shot.url} alt="" draggable={false} className="w-full h-full object-contain" />
      ) : shot && fallback ? (
        <FlatSprite {...fallback} />
      ) : shot ? (
        spare
      ) : null}
    </span>
  );
}

export function CreatureSprite({
  speciesId,
  turn = -0.3,
  palette = "normal",
  hat = null,
  size = 112,
  silhouette = false,
  className = "",
  label,
}: {
  speciesId: string;
  /** Giro en radianes: negativo mira a la izquierda. */
  turn?: number;
  palette?: PaletteId;
  hat?: string | null;
  size?: number;
  silhouette?: boolean;
  className?: string;
  label?: string;
}) {
  const def = getCreatureSprite(speciesId);
  return (
    <Portrait
      snapshot={`creature:${speciesId}:${turn}:${palette}:${hat ?? ""}`}
      fallback={{ matrix: def.frames[0], palette: def.palette }}
      size={size}
      silhouette={silhouette}
      className={className}
      label={label}
    />
  );
}

export function IconSprite({
  name,
  size = 24,
  className = "",
  label,
}: {
  name: keyof typeof ICON_SPRITES;
  size?: number;
  className?: string;
  label?: string;
}) {
  const def = ICON_SPRITES[name];
  if (!def) return null;
  return <Portrait snapshot={`icon:${name}`} fallback={def} size={size} className={className} label={label} />;
}

/** Icono 3D de los menús. Sin 3D queda el de línea. */
export function MenuSprite({ id, spare: Spare, size = 36, className = "" }: { id: string; spare: LucideIcon; size?: number; className?: string }) {
  return <Portrait snapshot={`menu:${id}`} size={size} className={className} spare={<Spare className="w-full h-full p-[15%]" strokeWidth={2.2} />} />;
}

/** Objeto de la mochila o la tienda. Sin 3D se muestra solo su nombre, que siempre va al lado. */
export function ItemSprite({ id, size = 64, className = "" }: { id: string; size?: number; className?: string }) {
  if (id === "huevo_brillante") return <CreatureSprite speciesId="egg" palette="dorado" size={size} className={className} />;
  return <Portrait snapshot={`item:${id}`} size={size} className={className} />;
}

export function IslandPortrait({ id, className = "" }: { id: string; className?: string }) {
  return <Portrait snapshot={`island:${id}` as SnapshotKey} size={160} className={className} />;
}
