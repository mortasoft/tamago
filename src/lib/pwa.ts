"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const INSTALL_DISMISSED_KEY = "tamago-install-dismissed";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function usePwa() {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [reconnected, setReconnected] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);
    setIsOnline(window.navigator.onLine);
    wasOfflineRef.current = !window.navigator.onLine;
    try {
      setDismissed(window.localStorage.getItem(INSTALL_DISMISSED_KEY) === "1");
    } catch {
      // Ignorar si no hay localStorage.
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      promptRef.current = e as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const onInstalled = () => {
      promptRef.current = null;
      setCanInstall(false);
      setIsStandalone(true);
    };
    const onOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setReconnected(true);
        window.setTimeout(() => setReconnected(false), 3200);
      }
    };
    const onOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
      setReconnected(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const event = promptRef.current;
    if (!event) return false;
    await event.prompt();
    const choice = await event.userChoice.catch(() => ({ outcome: "dismissed" as const }));
    promptRef.current = null;
    setCanInstall(false);
    if (choice.outcome === "accepted") {
      setIsStandalone(true);
      return true;
    }
    return false;
  }, []);

  const dismissInstall = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    } catch {
      // Ignorar si no hay localStorage.
    }
  }, []);

  return { canInstall, isStandalone, dismissed, isOnline, reconnected, promptInstall, dismissInstall };
}
