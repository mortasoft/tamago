"use client";

import { useMemo } from "react";
import { applyMood, type Mood } from "@/lib/game/mood";
import { getCreatureSprite, ICON_SPRITES, type PixelMatrix } from "@/lib/game/sprites";

interface PixelGridProps {
  matrix: PixelMatrix;
  palette: Record<string, string>;
  size?: number;
  silhouette?: boolean;
  className?: string;
  label?: string;
}

function PixelGrid({
  matrix,
  palette,
  size = 96,
  silhouette = false,
  className = "",
  label,
}: PixelGridProps) {
  const rects = useMemo(() => {
    const items: Array<{ x: number; y: number; fill: string }> = [];
    for (let y = 0; y < matrix.length; y += 1) {
      const row = matrix[y];
      for (let x = 0; x < row.length; x += 1) {
        const ch = row[x];
        if (ch === ".") continue;
        const color = silhouette ? "#2b3248" : palette[ch];
        if (!color) continue;
        items.push({ x, y, fill: color });
      }
    }
    return items;
  }, [matrix, palette, silhouette]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`pixel-render select-none ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width="1" height="1" fill={r.fill} />
      ))}
    </svg>
  );
}

export function CreatureSprite({
  speciesId,
  frame = 0,
  size = 112,
  silhouette = false,
  mood = "neutral",
  className = "",
  label,
}: {
  speciesId: string;
  mood?: Mood;
  frame?: 0 | 1;
  size?: number;
  silhouette?: boolean;
  className?: string;
  label?: string;
}) {
  const def = getCreatureSprite(speciesId);
  const { matrix, palette } = useMemo(
    () => applyMood(def.frames[frame] ?? def.frames[0], def.palette, mood),
    [def, frame, mood]
  );
  return (
    <PixelGrid
      matrix={matrix}
      palette={palette}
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
  return (
    <PixelGrid
      matrix={def.matrix}
      palette={def.palette}
      size={size}
      className={className}
      label={label}
    />
  );
}
