"use client";

import { ChevronLeft, ChevronRight, CircleDollarSign } from "lucide-react";
import { useState } from "react";
import type { Haul } from "@/lib/expedition-service";

/** Envía una orden al servidor, actualiza la partida y devuelve el resultado para mostrarlo. */
export type Send = (url: string, body: unknown) => Promise<{ ok: boolean; message: string; haul?: Haul }>;

export function Coins({ amount, prefix = "", label }: { amount: number; prefix?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      {label && <span>{label}</span>}
      <CircleDollarSign className="w-4.5 h-4.5" strokeWidth={2.6} aria-hidden />
      <span>
        {prefix}
        {amount}
        <span className="sr-only"> monedas</span>
      </span>
    </span>
  );
}

export function Notice({ value }: { value: { ok: boolean; message: string } | null }) {
  return (
    <p role="status" className={value?.message ? `notice ${value.ok ? "" : "notice-bad"}` : "sr-only"}>
      {value?.message}
    </p>
  );
}

/** Reparte una lista en páginas. Al quedarse corta (se gasta o se borra algo) vuelve a la última que exista. */
export function usePages<T>(list: T[], size: number) {
  const [wanted, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = Math.min(wanted, pages - 1);
  return { items: list.slice(page * size, (page + 1) * size), page, pages, setPage };
}

/** Flechas de página. Con una sola página no ocupa sitio. */
export function Pager({ page, pages, onPage, label, className = "" }: { page: number; pages: number; onPage: (page: number) => void; label: string; className?: string }) {
  if (pages < 2) return null;
  return (
    <div role="group" aria-label={label} className={`flex shrink-0 items-center justify-center gap-1 text-sm font-extrabold ${className}`}>
      <button type="button" aria-label="Página anterior" disabled={page === 0} onClick={() => onPage(page - 1)} className="page-button">
        <ChevronLeft className="w-5 h-5" strokeWidth={2.8} aria-hidden />
      </button>
      <span aria-live="polite" className="min-w-13 text-center tabular-nums">
        {page + 1} de {pages}
      </span>
      <button type="button" aria-label="Página siguiente" disabled={page === pages - 1} onClick={() => onPage(page + 1)} className="page-button">
        <ChevronRight className="w-5 h-5" strokeWidth={2.8} aria-hidden />
      </button>
    </div>
  );
}

/** Pestañas de una ventana. */
export function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: Array<{ id: T; label: string; badge?: number }>; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="tabs shrink-0">
      {tabs.map((t) => (
        <button key={t.id} type="button" aria-pressed={value === t.id} onClick={() => onChange(t.id)}>
          {t.label}
          {t.badge ? (
            <span className="tab-badge">
              {t.badge}
              <span className="sr-only"> por cobrar</span>
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
