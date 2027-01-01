import { CircleDollarSign } from "lucide-react";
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
