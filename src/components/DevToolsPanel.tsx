"use client";

export function DevToolsPanel({
  onSimulate,
}: {
  onSimulate: (mode: "advance_hours" | "add_xp" | "add_poop" | "make_sick" | "force_evo" | "kill") => void;
}) {
  return (
    <div className="tamago-aux-frame rounded-2xl bg-slate-900/90 text-white p-3 sm:p-4 border border-slate-700">
      <p className="font-pixel text-[9px] sm:text-[11px] text-amber-300 mb-2">
        PANEL QA (SOLO DESARROLLO)
      </p>
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-bold">
        <button
          type="button"
          onClick={() => onSimulate("advance_hours")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 py-1.5"
        >
          +6h tiempo
        </button>
        <button
          type="button"
          onClick={() => onSimulate("add_xp")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 py-1.5"
        >
          +200 XP
        </button>
        <button
          type="button"
          onClick={() => onSimulate("add_poop")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 py-1.5"
        >
          +1 Caca
        </button>
        <button
          type="button"
          onClick={() => onSimulate("make_sick")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 py-1.5"
        >
          Enfermar
        </button>
        <button
          type="button"
          onClick={() => onSimulate("force_evo")}
          className="rounded-lg bg-emerald-700 hover:bg-emerald-600 py-1.5"
        >
          Listo Evo
        </button>
        <button
          type="button"
          onClick={() => onSimulate("kill")}
          className="rounded-lg bg-rose-700 hover:bg-rose-600 py-1.5"
        >
          Probar muerte
        </button>
      </div>
    </div>
  );
}
