"use client";

import {
  Bath,
  BookOpen,
  CircleHelp,
  Gamepad2,
  HeartPulse,
  Moon,
  Pause,
  Play,
  Settings,
  Utensils,
  Cookie,
} from "lucide-react";
import type { ReactNode } from "react";
import { SHELL_THEMES } from "@/lib/themes";
import type { ShellTheme } from "@/lib/game/types";

export interface DockActionItem {
  id:
    | "meal"
    | "snack"
    | "clean"
    | "play"
    | "lights"
    | "heal"
    | "pause"
    | "bestiary";
  label: string;
  disabled?: boolean;
  active?: boolean;
  badge?: number | string;
}

const ICONS: Record<DockActionItem["id"], ReactNode> = {
  meal: <Utensils className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  snack: <Cookie className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  clean: <Bath className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  play: <Gamepad2 className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  lights: <Moon className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  heal: <HeartPulse className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  pause: <Pause className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
  bestiary: <BookOpen className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />,
};

interface TamagotchiShellProps {
  theme: ShellTheme;
  items: DockActionItem[];
  selectedIndex: number;
  isPaused: boolean;
  onSelectIndex: (idx: number) => void;
  onActivateItem: (id: DockActionItem["id"]) => void;
  onPressA: () => void;
  onPressB: () => void;
  onPressC: () => void;
  onOpenSettings: () => void;
  onOpenMemorial: () => void;
  onOpenHelp: () => void;
  bestiaryProgress: string;
  children: ReactNode;
}

const ICON_BUTTON =
  "w-11 h-11 rounded-full bg-white/60 hover:bg-white flex items-center justify-center text-[#1f2438] transition-colors";

function DockButton({
  item,
  index,
  selected,
  icon,
  note,
  onPress,
}: {
  item: DockActionItem;
  index: number;
  selected: boolean;
  icon: ReactNode;
  note?: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      data-dock-index={index}
      disabled={item.disabled}
      aria-pressed={item.active}
      onClick={onPress}
      className={`relative min-w-0 min-h-11 tiny:py-0 tiny:gap-0 flex flex-col items-center justify-center gap-0.5 py-[clamp(0.3rem,calc(var(--u)*1.7),0.85rem)] rounded-[clamp(0.75rem,calc(var(--u)*2.8),1.2rem)] border-2 text-[clamp(0.72rem,calc(var(--u)*2.3),0.9rem)] font-extrabold transition-colors ${
        item.active ? "bg-amber-300 text-amber-950" : "bg-white text-[#1f2438] hover:bg-[#f1f3fb]"
      } ${
        selected ? "border-[#1f2438]" : "border-transparent"
      } disabled:bg-white/50 disabled:text-[#1f2438]/55`}
    >
      {icon}
      <span className="leading-none">{item.label}</span>
      {note && (
        <span className="text-[clamp(0.7rem,calc(var(--u)*1.9),0.8rem)] leading-none tabular-nums">
          {note}
        </span>
      )}
      {item.badge !== undefined && !item.disabled && (
        <span
          aria-label={typeof item.badge === "number" ? `${item.badge} por limpiar` : "Lo necesita"}
          className="absolute -top-1.5 -right-1 px-1 min-w-5 h-5 rounded-full bg-[#c4183f] text-white text-xs flex items-center justify-center border-2 border-white"
        >
          {item.badge}
        </span>
      )}
    </button>
  );
}

export function TamagotchiShell({
  theme,
  items,
  selectedIndex,
  isPaused,
  onSelectIndex,
  onActivateItem,
  onPressA,
  onPressB,
  onPressC,
  onOpenSettings,
  onOpenMemorial,
  onOpenHelp,
  bestiaryProgress,
  children,
}: TamagotchiShellProps) {
  const cfg = SHELL_THEMES[theme] ?? SHELL_THEMES.sakura;

  const renderDock = (from: number, to: number) =>
    items.slice(from, to).map((item, offset) => {
      const index = from + offset;
      return (
        <DockButton
          key={item.id}
          item={item}
          index={index}
          selected={selectedIndex === index}
          icon={
            item.id === "pause" && isPaused ? (
              <Play className="w-[clamp(1rem,calc(var(--u)*4.2),1.7rem)] h-[clamp(1rem,calc(var(--u)*4.2),1.7rem)]" />
            ) : (
              ICONS[item.id]
            )
          }
          note={item.id === "bestiary" ? bestiaryProgress : undefined}
          onPress={() => {
            onSelectIndex(index);
            onActivateItem(item.id);
          }}
        />
      );
    });

  return (
    <div
      className="tamago-shell-frame rounded-[clamp(2.4rem,calc(var(--u)*9),4.6rem)] p-[clamp(1rem,calc(var(--u)*4),2rem)] shell-3d border-4 compact:py-1.5 tiny:py-1 compact:gap-2 tiny:gap-1 flex flex-col gap-[clamp(0.75rem,calc(var(--u)*3),1.5rem)] relative wide:grid wide:grid-cols-[clamp(10.5rem,24vw,12rem)_minmax(0,1fr)] wide:grid-rows-[1fr_auto]"
      style={{
        background: cfg.shellGradient,
        borderColor: cfg.shellBorder,
      }}
    >
      {/* Cabecera de la carcasa */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center wide:flex wide:flex-wrap wide:justify-center wide:content-start wide:gap-2">
        <button
          type="button"
          onClick={onOpenMemorial}
          className="justify-self-start min-h-11 px-3 rounded-full bg-white/60 hover:bg-white text-[clamp(0.78rem,calc(var(--u)*2.5),0.95rem)] font-extrabold text-[#1f2438] transition-colors"
        >
          Memorial
        </button>

        <div className="flex flex-col items-center wide:order-first wide:w-full">
          <div
            className="w-[clamp(1.25rem,calc(var(--u)*6),2.5rem)] h-[clamp(1.25rem,calc(var(--u)*6),2.5rem)] rounded-full border-2 bg-white/35 mb-0.5 shadow-inner wide:hidden compact:hidden"
            style={{ borderColor: cfg.shellBorder }}
          />
          <h1
            className="font-pixel text-[clamp(1rem,calc(var(--u)*4.8),2rem)] tracking-wide leading-none"
            style={{ color: cfg.labelColor }}
          >
            TAMAGO
          </h1>
        </div>

        <div className="justify-self-end flex gap-1">
          <button type="button" onClick={onOpenHelp} aria-label="Cómo se juega" className={ICON_BUTTON}>
            <CircleHelp className="w-5 h-5" />
          </button>
          <button type="button" onClick={onOpenSettings} aria-label="Abrir ajustes" className={ICON_BUTTON}>
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bisel + acciones táctiles + pantalla LCD */}
      <div
        className="rounded-[clamp(1.5rem,calc(var(--u)*5.5),2.75rem)] p-[clamp(0.5rem,calc(var(--u)*2.6),1.25rem)] border-4 shadow-inner tiny:p-1 tiny:gap-1 flex flex-col gap-[clamp(0.5rem,calc(var(--u)*2),1rem)] wide:col-start-2 wide:row-start-1 wide:row-span-2 wide:grid wide:grid-cols-[4.1rem_minmax(0,1fr)_4.1rem]"
        style={{ backgroundColor: cfg.bezelBg, borderColor: cfg.shellBorder }}
      >
        <div className="grid grid-cols-4 wide:grid-cols-1 gap-[clamp(0.25rem,calc(var(--u)*1.6),0.75rem)]">
          {renderDock(0, 4)}
        </div>

        {children}

        <div className="grid grid-cols-4 wide:grid-cols-1 gap-[clamp(0.25rem,calc(var(--u)*1.6),0.75rem)]">
          {renderDock(4, 8)}
        </div>
      </div>

      {/* 3 Botones físicos virtuales A / B / C */}
      <div className="tiny:hidden compact:py-0 flex items-start justify-center gap-[clamp(1.75rem,calc(var(--u)*8),3.75rem)] wide:gap-2 pt-[clamp(0.25rem,calc(var(--u)*1),0.5rem)] pb-[clamp(0.5rem,calc(var(--u)*2),1rem)]">
        <div className="flex flex-col items-center gap-[clamp(0.25rem,calc(var(--u)*1),0.5rem)]">
          <button
            type="button"
            onClick={onPressA}
            aria-label="Botón A: siguiente acción"
            className="shell-btn w-[clamp(3rem,calc(var(--u)*12.5),5rem)] h-[clamp(3rem,calc(var(--u)*12.5),5rem)] rounded-full border-2 font-pixel text-[clamp(0.9rem,calc(var(--u)*3.6),1.5rem)] flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: cfg.buttonBg,
              borderColor: cfg.buttonBorder,
              color: cfg.buttonText,
            }}
          >
            A
          </button>
          <span
            className="text-[clamp(0.75rem,calc(var(--u)*2.2),0.9rem)] font-extrabold"
            style={{ color: cfg.labelColor }}
          >
            Siguiente
          </span>
        </div>

        <div className="flex flex-col items-center gap-[clamp(0.25rem,calc(var(--u)*1),0.5rem)] translate-y-[clamp(0.6rem,calc(var(--u)*2.4),1.1rem)]">
          <button
            type="button"
            onClick={onPressB}
            aria-label="Botón B: confirmar"
            className="shell-btn w-[clamp(3.5rem,calc(var(--u)*14.5),5.75rem)] h-[clamp(3.5rem,calc(var(--u)*14.5),5.75rem)] rounded-full border-2 font-pixel text-[clamp(1rem,calc(var(--u)*4.2),1.75rem)] flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: cfg.buttonBg,
              borderColor: cfg.buttonBorder,
              color: cfg.buttonText,
            }}
          >
            B
          </button>
          <span
            className="text-[clamp(0.75rem,calc(var(--u)*2.2),0.9rem)] font-extrabold"
            style={{ color: cfg.labelColor }}
          >
            OK
          </span>
        </div>

        <div className="flex flex-col items-center gap-[clamp(0.25rem,calc(var(--u)*1),0.5rem)]">
          <button
            type="button"
            onClick={onPressC}
            aria-label="Botón C: acción anterior"
            className="shell-btn w-[clamp(3rem,calc(var(--u)*12.5),5rem)] h-[clamp(3rem,calc(var(--u)*12.5),5rem)] rounded-full border-2 font-pixel text-[clamp(0.9rem,calc(var(--u)*3.6),1.5rem)] flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: cfg.buttonBg,
              borderColor: cfg.buttonBorder,
              color: cfg.buttonText,
            }}
          >
            C
          </button>
          <span
            className="text-[clamp(0.75rem,calc(var(--u)*2.2),0.9rem)] font-extrabold"
            style={{ color: cfg.labelColor }}
          >
            Anterior
          </span>
        </div>
      </div>
    </div>
  );
}
