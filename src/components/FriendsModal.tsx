"use client";

import { Check, Copy, ExternalLink, Gift, Share2 } from "lucide-react";
import { useState } from "react";
import { useRemote } from "@/lib/use-remote";
import { GameDialog, LoadError } from "./GameDialog";

interface VisitMeResponse {
  code: string;
  url: string;
  hostName: string;
  giftsReceived: number;
}

function parseInputCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const fromUrl = trimmed.match(/\/visitar\/([0-9a-f-\s]+)/i)?.[1] ?? trimmed;
  const clean = fromUrl.replace(/[-\s]/g, "").toLowerCase();
  if (!/^[0-9a-f]{12}$/.test(clean)) return null;
  const up = clean.toUpperCase();
  return `${up.slice(0, 4)}-${up.slice(4, 8)}-${up.slice(8, 12)}`;
}

export function FriendsModal({ onClose }: { onClose: () => void }) {
  const { data, status, reload } = useRemote<VisitMeResponse>("/api/visit/me");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function copy(text: string, kind: "code" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("No se pudo copiar automáticamente.");
    }
  }

  async function share() {
    if (!data || !navigator.share) return;
    await navigator
      .share({
        title: `Visita la isla de ${data.hostName} en Tamago`,
        text: `Entra a ver mi mascota en Tamago (código: ${data.code})`,
        url: data.url,
      })
      .catch(() => {});
  }

  function handleVisit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = parseInputCode(input);
    if (!normalized) {
      setError("Escribe un código de 12 caracteres (ej. ABCD-1234-EF56) o pega el enlace de visita.");
      return;
    }
    setError(null);
    window.location.href = `/visitar/${normalized}`;
  }

  return (
    <GameDialog title="Amigos" subtitle="Comparte tu isla o visita la de un amigo" maxWidth={480} onClose={onClose}>
      <div className="space-y-4">
        <section className="rounded-2xl bg-white/90 p-4 space-y-3 border-2 border-[#1f2438]/10">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base">Tu isla</h3>
            {data && (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#fff1c2] text-[#7a4b00]">
                <Gift className="w-3.5 h-3.5" aria-hidden />
                {data.giftsReceived} {data.giftsReceived === 1 ? "regalo" : "regalos"}
              </span>
            )}
          </div>

          {status === "loading" && (
            <p role="status" className="text-sm font-bold opacity-75">
              Generando tu código...
            </p>
          )}
          {status === "error" && (
            <LoadError message="No se pudo cargar tu código." onRetry={() => void reload()} />
          )}
          {status === "ready" && data && (
            <>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#eef1f8] px-3 py-2.5">
                <code className="font-display text-base tracking-wider select-all">{data.code}</code>
                <button
                  type="button"
                  onClick={() => void copy(data.code, "code")}
                  className="quiet-button shrink-0 text-xs"
                >
                  {copied === "code" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied === "code" ? "Copiado" : "Copiar"}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void copy(data.url, "link")}
                  className="min-h-11 flex-1 rounded-xl bg-[#1f2438] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2"
                >
                  {copied === "link" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied === "link" ? "Enlace copiado" : "Copiar enlace"}
                </button>
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <button
                    type="button"
                    onClick={() => void share()}
                    aria-label="Compartir enlace"
                    className="min-h-11 px-4 rounded-xl bg-[#eef1f8] text-[#1f2438] text-sm font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        <form onSubmit={handleVisit} className="rounded-2xl bg-white/90 p-4 space-y-3 border-2 border-[#1f2438]/10">
          <h3 className="font-display text-base">Visitar una isla</h3>
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Código XXXX-XXXX-XXXX o enlace"
            className="name-field"
          />
          {error && (
            <p role="alert" className="text-xs font-extrabold text-[#a30f34]">
              {error}
            </p>
          )}
          <button type="submit" className="cta inline-flex items-center justify-center gap-2">
            <ExternalLink className="w-4 h-4" aria-hidden />
            Ir a la isla
          </button>
        </form>
      </div>
    </GameDialog>
  );
}
