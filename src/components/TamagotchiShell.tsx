"use client";

import {
  Bath,
  BookOpen,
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
  meal: <Utensils className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  snack: <Cookie className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  clean: <Bath className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  play: <Gamepad2 className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  lights: <Moon className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  heal: <HeartPulse className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  pause: <Pause className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
  bestiary: <BookOpen className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />,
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
  bestiaryProgress: string;
  children: ReactNode;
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
  bestiaryProgress,
  children,
}: TamagotchiShellProps) {
  const cfg = SHELL_THEMES[theme] ?? SHELL_THEMES.sakura;

  return (
    <div
      className="tamago-shell-frame rounded-[clamp(2.4rem,9cqw,4.6rem)] p-[clamp(1rem,4cqw,2rem)] shell-3d border-4 flex flex-col gap-[clamp(0.75rem,3cqw,1.5rem)] relative"
      style={{
        background: cfg.shellGradient,
        borderColor: cfg.shellBorder,
      }}
    >
      {/* Cabecera de la carcasa */}
      <div className="flex items-center justify-between px-[clamp(0.5rem,2cqw,1rem)]">
        <button
          type="button"
          onClick={onOpenMemorial}
          className="px-[clamp(0.65rem,2.5cqw,1.25rem)] py-[clamp(0.25rem,1cqw,0.5rem)] rounded-full bg-white/45 hover:bg-white/70 text-[clamp(0.65rem,2.5cqw,0.95rem)] font-extrabold text-[#1f2438] border border-black/10 transition"
        >
          Memorial
        </button>

        <div className="flex flex-col items-center">
          <div
            className="w-[clamp(1.5rem,6cqw,2.5rem)] h-[clamp(1.5rem,6cqw,2.5rem)] rounded-full border-2 bg-white/35 mb-0.5 shadow-inner"
            style={{ borderColor: cfg.shellBorder }}
          />
          <span
            className="font-pixel text-[clamp(1rem,4.8cqw,2rem)] tracking-widest leading-none"
            style={{ color: cfg.labelColor }}
          >
            TAMAGO
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir ajustes"
          className="w-[clamp(2rem,8cqw,3rem)] h-[clamp(2rem,8cqw,3rem)] rounded-full bg-white/45 hover:bg-white/70 flex items-center justify-center text-[#1f2438] border border-black/10 transition"
        >
          <Settings className="w-[clamp(1rem,4cqw,1.5rem)] h-[clamp(1rem,4cqw,1.5rem)]" />
        </button>
      </div>

      {/* Bisel + Barra de iconos táctiles + Pantalla LCD */}
      <div
        className="rounded-[clamp(1.5rem,5.5cqw,2.75rem)] p-[clamp(0.625rem,2.6cqw,1.25rem)] border-4 shadow-inner flex flex-col gap-[clamp(0.5rem,2cqw,1rem)]"
        style={{
          backgroundColor: cfg.bezelBg,
          borderColor: cfg.shellBorder,
        }}
      >
        {/* Fila superior de 4 iconos directos */}
        <div className="grid grid-cols-4 gap-[clamp(0.375rem,1.6cqw,0.75rem)]">
          {items.slice(0, 4).map((item, idx) => {
            const isSelected = selectedIndex === idx;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  onSelectIndex(idx);
                  onActivateItem(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-[clamp(0.125rem,0.6cqw,0.35rem)] py-[clamp(0.4rem,1.9cqw,0.85rem)] rounded-[clamp(0.75rem,2.8cqw,1.2rem)] border text-[clamp(0.58rem,2.3cqw,0.9rem)] font-extrabold transition ${
                  isSelected
                    ? "bg-[#1f2438] text-white border-[#1f2438] scale-[1.03]"
                    : "bg-white/80 text-[#1f2438] border-black/10 hover:bg-white"
                } disabled:opacity-40`}
              >
                {ICONS[item.id]}
                <span className="leading-none">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-1 px-1.5 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center border border-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Pantalla central */}
        {children}

        {/* Fila inferior de 4 iconos directos */}
        <div className="grid grid-cols-4 gap-[clamp(0.375rem,1.6cqw,0.75rem)]">
          {items.slice(4, 8).map((item, localIdx) => {
            const idx = localIdx + 4;
            const isSelected = selectedIndex === idx;
            const icon =
              item.id === "pause" && isPaused ? (
                <Play className="w-[clamp(1rem,4.2cqw,1.7rem)] h-[clamp(1rem,4.2cqw,1.7rem)]" />
              ) : (
                ICONS[item.id]
              );
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  onSelectIndex(idx);
                  onActivateItem(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-[clamp(0.125rem,0.6cqw,0.35rem)] py-[clamp(0.4rem,1.9cqw,0.85rem)] rounded-[clamp(0.75rem,2.8cqw,1.2rem)] border text-[clamp(0.58rem,2.3cqw,0.9rem)] font-extrabold transition ${
                  item.active
                    ? "bg-amber-300 text-amber-950 border-amber-600"
                    : isSelected
                      ? "bg-[#1f2438] text-white border-[#1f2438] scale-[1.03]"
                      : "bg-white/80 text-[#1f2438] border-black/10 hover:bg-white"
                } disabled:opacity-40`}
              >
                {icon}
                <span className="leading-none">{item.label}</span>
                {item.id === "bestiary" && (
                  <span className="text-[clamp(0.5rem,1.9cqw,0.75rem)] opacity-75 leading-none">
                    {bestiaryProgress}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Botones físicos virtuales A / B / C */}
      <div className="flex items-start justify-center gap-[clamp(1.75rem,8cqw,3.75rem)] pt-[clamp(0.25rem,1cqw,0.5rem)] pb-[clamp(0.5rem,2cqw,1rem)]">
        <div className="flex flex-col items-center gap-[clamp(0.25rem,1cqw,0.5rem)]">
          <button
            type="button"
            onClick={onPressA}
            aria-label="Botón A (Elegir)"
            className="shell-btn w-[clamp(3rem,12.5cqw,5rem)] h-[clamp(3rem,12.5cqw,5rem)] rounded-full border-2 font-pixel text-[clamp(0.9rem,3.6cqw,1.5rem)] flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: cfg.buttonBg,
              borderColor: cfg.buttonBorder,
              color: cfg.buttonText,
            }}
          >
            A
          </button>
          <span
            className="text-[clamp(0.55rem,2.2cqw,0.85rem)] font-extrabold uppercase tracking-wider opacity-85"
            style={{ color: cfg.labelColor }}
          >
            Elegir
          </span>
        </div>

        <div className="flex flex-col items-center gap-[clamp(0.25rem,1cqw,0.5rem)] translate-y-[clamp(0.6rem,2.4cqw,1.1rem)]">
          <button
            type="button"
            onClick={onPressB}
            aria-label="Botón B (OK)"
            className="shell-btn w-[clamp(3.5rem,14.5cqw,5.75rem)] h-[clamp(3.5rem,14.5cqw,5.75rem)] rounded-full border-2 font-pixel text-[clamp(1rem,4.2cqw,1.75rem)] flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: cfg.buttonBg,
              borderColor: cfg.buttonBorder,
              color: cfg.buttonText,
            }}
          >
            B
          </button>
          <span
            className="text-[clamp(0.55rem,2.2cqw,0.85rem)] font-extrabold uppercase tracking-wider opacity-85"
            style={{ color: cfg.labelColor }}
          >
            OK
          </span>
        </div>

        <div className="flex flex-col items-center gap-[clamp(0.25rem,1cqw,0.5rem)]">
          <button
            type="button"
            onClick={onPressC}
            aria-label="Botón C (Atrás)"
            className="shell-btn w-[clamp(3rem,12.5cqw,5rem)] h-[clamp(3rem,12.5cqw,5rem)] rounded-full border-2 font-pixel text-[clamp(0.9rem,3.6cqw,1.5rem)] flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: cfg.buttonBg,
              borderColor: cfg.buttonBorder,
              color: cfg.buttonText,
            }}
          >
            C
          </button>
          <span
            className="text-[clamp(0.55rem,2.2cqw,0.85rem)] font-extrabold uppercase tracking-wider opacity-85"
            style={{ color: cfg.labelColor }}
          >
            Atrás
          </span>
        </div>
      </div>
    </div>
  );
}
