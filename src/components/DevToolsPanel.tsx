"use client";

export function DevToolsPanel({
  onSimulate,
}: {
  onSimulate: (mode: "advance_hours" | "add_xp" | "add_poop" | "make_sick" | "force_evo" | "kill") => void;
}) {
  return (
    <details className="dev-panel">
      <summary>QA</summary>
      <div className="grid grid-cols-2 gap-1.5 text-xs font-bold mt-2">
        <button
          type="button"
          onClick={() => onSimulate("advance_hours")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
        >
          +6h tiempo
        </button>
        <button
          type="button"
          onClick={() => onSimulate("add_xp")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
        >
          +200 XP
        </button>
        <button
          type="button"
          onClick={() => onSimulate("add_poop")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
        >
          +1 Caca
        </button>
        <button
          type="button"
          onClick={() => onSimulate("make_sick")}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2 min-h-11"
        >
          Enfermar
        </button>
        <button
          type="button"
          onClick={() => onSimulate("force_evo")}
          className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-2 min-h-11"
        >
          Listo Evo
        </button>
        <button
          type="button"
          onClick={() => onSimulate("kill")}
          className="rounded-lg bg-rose-700 hover:bg-rose-600 px-2 min-h-11"
        >
          Probar muerte
        </button>
      </div>
    </details>
  );
}
