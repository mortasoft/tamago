"use client";

import { BookOpen, CircleHelp, Flower2, GraduationCap, Images, Network, NotebookPen, Settings, Users, type LucideIcon } from "lucide-react";
import { GameDialog } from "./GameDialog";

export type MoreId = "evolution" | "diary" | "friends" | "sanctuary" | "album" | "bestiary" | "memorial" | "settings" | "help";

const LINKS: Array<{ id: MoreId; label: string; text: string; icon: LucideIcon }> = [
  { id: "evolution", label: "Evolución", text: "Qué puede llegar a ser", icon: Network },
  { id: "diary", label: "Diario", text: "Lo que escribe cada noche", icon: NotebookPen },
  { id: "friends", label: "Amigos", text: "Comparte o visita una isla", icon: Users },
  { id: "sanctuary", label: "Santuario", text: "Mascotas graduadas", icon: GraduationCap },
  { id: "album", label: "Álbum", text: "Fotos y momentos", icon: Images },
  { id: "bestiary", label: "Bestiario", text: "Especies y pistas", icon: BookOpen },
  { id: "memorial", label: "Memorial", text: "Las que ya no están", icon: Flower2 },
  { id: "settings", label: "Ajustes", text: "Sueño, avisos y aspecto", icon: Settings },
  { id: "help", label: "Ayuda", text: "Cómo se juega", icon: CircleHelp },
];

export function MoreModal({
  news,
  hasPet,
  onOpen,
  onClose,
}: {
  /** Novedades en cada sitio, en pocas palabras. */
  news: Partial<Record<MoreId, string>>;
  /** Sin mascota no hay línea evolutiva que enseñar. */
  hasPet: boolean;
  onOpen: (id: MoreId) => void;
  onClose: () => void;
}) {
  return (
    <GameDialog title="Más" maxWidth={440} onClose={onClose}>
      <ul className="row-list">
        {LINKS.filter((l) => hasPet || l.id !== "evolution").map(({ id, label, text, icon: Icon }) => (
          <li key={id}>
            <button type="button" onClick={() => onOpen(id)} className="row-button row-button-icon">
              <Icon className="w-6 h-6" strokeWidth={2.2} aria-hidden />
              <span className="font-display text-base">{label}</span>
              {news[id] ? <span className="news-chip">{news[id]}</span> : <span className="text-sm font-semibold">{text}</span>}
            </button>
          </li>
        ))}
      </ul>
    </GameDialog>
  );
}
