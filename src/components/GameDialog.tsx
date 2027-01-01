"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { playSound } from "@/lib/audio";

/**
 * Ventana del juguete. Usa <dialog> nativo: atrapa el foco, lo devuelve al
 * cerrar, se anuncia como diálogo y responde a Escape también desde un campo.
 */
export function GameDialog({
  title,
  subtitle,
  maxWidth = 540,
  onClose,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  maxWidth?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    playSound("open");
    return () => {
      playSound("close");
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="game-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCloseRef.current();
      }}
      onClose={(e) => {
        // El navegador puede cerrar sin "cancel" tras varios Escape seguidos.
        if (e.target === ref.current && !ref.current?.open) onCloseRef.current();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onCloseRef.current();
      }}
    >
      <div
        className="flex flex-col max-h-[88dvh] game-dialog-card p-4 sm:p-6"
        style={{
          width: `min(92vw, ${maxWidth}px)`,
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-3 shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-xl sm:text-2xl leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm font-bold text-[#454c66] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 min-h-11 px-4 rounded-full bg-[#1f2438] hover:bg-[#343b59] text-white text-sm font-extrabold transition-colors"
          >
            Cerrar
          </button>
        </div>
        <div className="min-h-0 flex flex-col overflow-y-auto -mx-1 px-1 pb-1">{children}</div>
      </div>
    </dialog>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="py-10 flex flex-col items-center text-center gap-3">
      <p className="text-sm font-bold">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 px-5 rounded-xl bg-[#1f2438] text-white text-sm font-extrabold"
      >
        Reintentar
      </button>
    </div>
  );
}
