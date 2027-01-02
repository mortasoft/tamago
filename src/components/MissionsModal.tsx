"use client";

import { useState } from "react";
import { ITEMS_BY_ID } from "@/lib/game/items";
import type { MissionDTO, ProgressDTO } from "@/lib/game/types";
import { GameDialog } from "./GameDialog";
import { Coins, Notice, Pager, Tabs, usePages, type Send } from "./game-ui";
import { ItemSprite } from "./PixelSprite";

type Kind = "mission" | "bonus" | "achievement" | "event";

export function MissionsModal({ progress, onSend, onClose }: { progress: ProgressDTO; onSend: Send; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);

  async function claim(kind: Kind, id = "") {
    if (busy) return;
    setBusy(true);
    setNotice(await onSend("/api/progress", { op: "claim", kind, id }));
    setBusy(false);
  }

  const row = (m: MissionDTO, kind: Kind) => {
    const ready = m.progress >= m.goal && !m.claimed;
    return (
      <li key={m.id} className="flex items-center gap-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{m.label}</p>
          <div className="flex items-center gap-2 mt-1">
            <div role="progressbar" aria-label={m.label} aria-valuenow={m.progress} aria-valuemin={0} aria-valuemax={m.goal} className="meter flex-1">
              <span style={{ width: `${(m.progress / m.goal) * 100}%`, background: "#22a45d" }} />
            </div>
            <span className="text-xs font-extrabold tabular-nums">
              {m.progress} de {m.goal}
            </span>
          </div>
        </div>
        {m.claimed ? (
          <span className="w-24 text-center text-sm font-extrabold text-[#147a43]">Cobrada</span>
        ) : (
          <button
            type="button"
            disabled={!ready || busy}
            onClick={() => void claim(kind, m.id)}
            aria-label={`Cobrar ${m.coins} monedas: ${m.label}`}
            className="claim-button"
          >
            <Coins amount={m.coins} prefix="+" />
          </button>
        )}
      </li>
    );
  };

  const { event, bonus } = progress;
  // Primero lo que se puede cobrar, luego lo que falta y al final lo cobrado.
  const rank = (a: MissionDTO) => (a.claimed ? 2 : a.progress >= a.goal ? 0 : 1);
  const achievements = [...progress.achievements].sort((a, b) => rank(a) - rank(b));
  const due = (list: MissionDTO[]) => list.filter((m) => rank(m) === 0).length;
  const today = due(progress.missions) + (bonus.ready && !bonus.claimed ? 1 : 0) + (event && !event.claimed ? 1 : 0);
  const [tab, setTab] = useState<"today" | "goals">(() => (!today && due(achievements) ? "goals" : "today"));
  const goals = usePages(achievements, 6);

  return (
    <GameDialog title="Misiones" subtitle={<Coins amount={progress.coins} label="Tienes" />} onClose={onClose}>
      <Tabs
        label="Sección"
        value={tab}
        onChange={(id) => {
          setTab(id);
          setNotice(null);
        }}
        tabs={[
          { id: "today", label: "Hoy", badge: today },
          { id: "goals", label: "Logros", badge: due(achievements) },
        ]}
      />
      <Notice value={notice} />
      {tab === "goals" ? (
        <>
          <ul className="row-list mt-2">{goals.items.map((m) => row(m, "achievement"))}</ul>
          <Pager {...goals} onPage={goals.setPage} label="Páginas de logros" className="mt-2" />
        </>
      ) : (
        <>
      {event && (
        <div className="event-strip">
          <ItemSprite id={event.gift} size={60} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-base leading-tight">{event.name}</p>
            <p className="text-sm font-bold">
              {event.claimed ? "Regalo recogido. ¡Pásalo bien!" : `De regalo: ${ITEMS_BY_ID[event.gift].name}`}
            </p>
          </div>
          {!event.claimed && (
            <button type="button" disabled={busy} onClick={() => void claim("event")} className="claim-button">
              Recoger
            </button>
          )}
        </div>
      )}

      <ul className="row-list mt-2">{progress.missions.map((m) => row(m, "mission"))}</ul>
      <div className="flex items-center gap-3 pt-3">
        <p className="flex-1 text-sm font-bold">Extra por cobrar las tres. Mañana habrá misiones nuevas.</p>
        {bonus.claimed ? (
          <span className="w-24 text-center text-sm font-extrabold text-[#147a43]">Cobrado</span>
        ) : (
          <button type="button" disabled={!bonus.ready || busy} onClick={() => void claim("bonus")} aria-label={`Cobrar extra de ${bonus.coins} monedas`} className="claim-button">
            <Coins amount={bonus.coins} prefix="+" />
          </button>
        )}
      </div>
        </>
      )}
    </GameDialog>
  );
}
