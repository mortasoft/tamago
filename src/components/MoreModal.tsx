"use client";

import { BookOpen, CircleHelp, Flower2, GraduationCap, Images, Network, NotebookPen, Settings, Users, type LucideIcon } from "lucide-react";
import { GameDialog } from "./GameDialog";
import { MenuSprite } from "./PixelSprite";

export type MoreId = "evolution" | "diary" | "friends" | "sanctuary" | "album" | "bestiary" | "memorial" | "settings" | "help";

interface Entry {
  id: MoreId;
  label: string;
  /** Se ve si el navegador no puede dibujar en 3D. */
  spare: LucideIcon;
  tint: string;
}
const PET: Entry[] = [
  { id: "evolution", label: "Evolución", spare: Network, tint: "#f0e4ff" },
  { id: "diary", label: "Diario", spare: NotebookPen, tint: "#e6e2ff" },
  { id: "album", label: "Álbum", spare: Images, tint: "#d8f1ff" },
];
const WORLD: Entry[] = [
  { id: "friends", label: "Amigos", spare: Users, tint: "#ffe3ea" },
  { id: "sanctuary", label: "Santuario", spare: GraduationCap, tint: "#e0e6ff" },
  { id: "bestiary", label: "Bestiario", spare: BookOpen, tint: "#d9f5e4" },
  { id: "memorial", label: "Memorial", spare: Flower2, tint: "#fdeecb" },
];
const TOOLS: Entry[] = [
  { id: "settings", label: "Ajustes", spare: Settings, tint: "" },
  { id: "help", label: "Ayuda", spare: CircleHelp, tint: "" },
];

export function MoreModal({
  petName,
  news,
  info,
  onOpen,
  onClose,
}: {
  /** Sin mascota no hay línea evolutiva que enseñar. */
  petName: string | null;
  /** Novedades en cada sitio, en pocas palabras. */
  news: Partial<Record<MoreId, string>>;
  /** Cómo va cada cosa cuando no hay novedades. */
  info: Partial<Record<MoreId, string>>;
  onOpen: (id: MoreId) => void;
  onClose: () => void;
}) {
  const card = ({ id, label, spare, tint }: Entry) => (
    <li key={id}>
      <button type="button" onClick={() => onOpen(id)} className="menu-card" data-news={news[id] ? "" : undefined} style={{ background: tint }}>
        <MenuSprite id={id} spare={spare} size={64} className="menu-card-icon" />
        <span className="font-display text-base leading-tight">{label}</span>
        <span className={news[id] ? "news-chip" : "menu-card-info"}>{news[id] ?? info[id]}</span>
      </button>
    </li>
  );
  return (
    <GameDialog title="Menú" maxWidth={520} onClose={onClose}>
      <div className="menu-dialog">
      <h3 className="section-title menu-title">{petName ?? "Recuerdos"}</h3>
      <ul className="menu-grid" data-columns={petName ? 3 : 2}>
        {PET.filter((e) => petName || e.id !== "evolution").map(card)}
      </ul>
      <h3 className="section-title">Tu mundo</h3>
      <ul className="menu-grid" data-columns={4}>
        {WORLD.map(card)}
      </ul>
      <div className="menu-tools mt-4 grid grid-cols-2 gap-2">
        {TOOLS.map(({ id, label, spare }) => (
          <button key={id} type="button" onClick={() => onOpen(id)} className="quiet-button flex items-center justify-center gap-2">
            <MenuSprite id={id} spare={spare} size={28} /> {label}
          </button>
        ))}
      </div>
      </div>
    </GameDialog>
  );
}
