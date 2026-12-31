"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import {
  dismissPushPrompt,
  fetchVapidConfig,
  isIosBrowser,
  isPushPromptEligible,
  readPushPromptDismissedAt,
  subscribeToPush,
  type PushPromptMode,
} from "@/lib/push-client";

interface PushPromptBannerProps {
  petName: string;
  visible: boolean;
  onSubscribed?: () => void;
}

export function PushPromptBanner({ petName, visible, onSubscribed }: PushPromptBannerProps) {
  const [mode, setMode] = useState<PushPromptMode>("hidden");
  const [vapidKey, setVapidKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const supported =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    const iosNonStandalone = isIosBrowser(navigator.userAgent, navigator.maxTouchPoints) && !standalone;

    void fetchVapidConfig()
      .then(async ({ enabled, publicKey }) => {
        if (!alive) return;
        let subscribed = false;
        if (supported) {
          const reg = await navigator.serviceWorker.ready.catch(() => null);
          const sub = await reg?.pushManager?.getSubscription().catch(() => null);
          subscribed = Boolean(sub);
        }
        if (!alive) return;
        setVapidKey(publicKey);
        setMode(
          isPushPromptEligible({
            supported,
            vapidEnabled: enabled && Boolean(publicKey),
            permission: supported ? Notification.permission : "unsupported",
            subscribed,
            dismissedAt: readPushPromptDismissedAt(),
            now: Date.now(),
            isIosNonStandalone: iosNonStandalone,
          })
        );
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  if (!visible || mode === "hidden") return null;

  async function handleEnable() {
    if (!vapidKey || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await subscribeToPush(vapidKey);
      if (result.ok) {
        setMode("hidden");
        onSubscribed?.();
      } else {
        setError(result.message);
        if (result.reason === "denied") {
          dismissPushPrompt();
        }
      }
    } catch {
      setError("No se pudieron activar los avisos. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  function handleDismiss() {
    dismissPushPrompt();
    setMode("hidden");
  }

  return (
    <aside className="push-prompt-card" aria-label="Aviso de notificaciones">
      <div className="flex items-start gap-2.5">
        <Bell className="w-5 h-5 shrink-0 mt-0.5 text-emerald-700" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold">
            {mode === "ios_install"
              ? "Activa avisos en tu iPhone o iPad"
              : `¿Avisos para ${petName}?`}
          </p>
          <p className="mt-0.5 text-xs font-semibold leading-snug opacity-85">
            {mode === "ios_install"
              ? `Toca Compartir → Añadir a pantalla de inicio para recibir alertas de ${petName}.`
              : "Te avisaré si tiene hambre, necesita limpieza o se enferma."}
          </p>
          {error && (
            <p role="alert" className="mt-1 text-xs font-extrabold text-[#a30f34]">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mt-2.5">
        {mode === "prompt" ? (
          <>
            <button type="button" onClick={handleDismiss} className="quiet-button text-xs">
              Ahora no
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleEnable()}
              className="push-prompt-accept"
            >
              {busy ? "Activando..." : "Activar avisos"}
            </button>
          </>
        ) : (
          <button type="button" onClick={handleDismiss} className="quiet-button text-xs">
            Entendido
          </button>
        )}
      </div>
    </aside>
  );
}
