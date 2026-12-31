"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playSound } from "@/lib/audio";
import { vibrate } from "@/lib/haptics";
import type {
  MemorialEntryDTO,
  MiniGameType,
  PetActionType,
  PetDTO,
  UserPublic,
} from "@/lib/game/types";
import { BestiaryModal } from "./BestiaryModal";
import { DevToolsPanel } from "./DevToolsPanel";
import { MemorialModal } from "./MemorialModal";
import { MiniGameModal } from "./minigames/MiniGameModal";
import { PetScreen } from "./PetScreen";
import { SettingsModal } from "./SettingsModal";
import { TamagotchiShell, type DockActionItem } from "./TamagotchiShell";

interface TamagoAppProps {
  initialUser: UserPublic;
  initialPet: PetDTO | null;
  initialLatestMemorial: MemorialEntryDTO | null;
  initialBestiarySummary: { unlockedCount: number; totalCount: number };
  isDev: boolean;
}

type ActiveModal = "none" | "minigame" | "bestiary" | "memorial" | "settings";

export function TamagoApp({
  initialUser,
  initialPet,
  initialLatestMemorial,
  initialBestiarySummary,
  isDev,
}: TamagoAppProps) {
  const [user, setUser] = useState<UserPublic>(initialUser);
  const [pet, setPet] = useState<PetDTO | null>(initialPet);
  const [latestMemorial, setLatestMemorial] = useState<MemorialEntryDTO | null>(
    initialLatestMemorial
  );
  const [bestiarySummary, setBestiarySummary] = useState(initialBestiarySummary);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [effect, setEffect] = useState<
    "none" | "feed_meal" | "feed_snack" | "clean" | "heal" | "happy"
  >("none");
  const [isBusy, setIsBusy] = useState(false);
  const msgTimerRef = useRef<number | null>(null);
  const effectTimerRef = useRef<number | null>(null);

  const showMessage = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => setStatusMessage(null), 3600);
  }, []);

  const flashEffect = useCallback(
    (next: "feed_meal" | "feed_snack" | "clean" | "heal" | "happy") => {
      setEffect(next);
      if (effectTimerRef.current) window.clearTimeout(effectTimerRef.current);
      effectTimerRef.current = window.setTimeout(() => setEffect("none"), 1300);
    },
    []
  );

  const refreshPet = useCallback(async () => {
    try {
      const res = await fetch("/api/pet", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/";
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setPet(data.pet ?? null);
      setLatestMemorial(data.latestMemorial ?? null);
      if (data.bestiarySummary) {
        setBestiarySummary(data.bestiarySummary);
      }
    } catch {
      // Ignorar fallo transitorio de red
    }
  }, []);

  // Registrar Service Worker PWA y detectar timezone inicial
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browserTz && initialUser.timezone === "America/Mexico_City" && browserTz !== initialUser.timezone) {
      fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone: browserTz }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.user) setUser(data.user);
        })
        .catch(() => {});
    }
  }, [initialUser.timezone]);

  // Polling suave + sincronización al volver a foco
  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshPet();
    }, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshPet();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshPet]);

  // Sincronización más rápida durante etapa de huevo
  useEffect(() => {
    if (!pet || pet.stage !== "egg" || pet.status !== "alive") return;
    if (pet.eggProgress >= 100) return;
    const id = window.setInterval(() => {
      void refreshPet();
    }, 5_000);
    return () => window.clearInterval(id);
  }, [pet, refreshPet]);

  const performAction = useCallback(
    async (action: PetActionType) => {
      if (isBusy) return;
      setIsBusy(true);
      vibrate(14);
      try {
        const res = await fetch("/api/pet/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await res.json().catch(() => ({}));
        if (data.pet) setPet(data.pet);
        if (data.message) showMessage(data.message);

        if (data.ok) {
          if (action === "feed_meal") {
            playSound("feed", user.soundEnabled);
            flashEffect("feed_meal");
          } else if (action === "feed_snack") {
            playSound("feed", user.soundEnabled);
            flashEffect("feed_snack");
          } else if (action === "clean") {
            playSound("clean", user.soundEnabled);
            flashEffect("clean");
          } else if (action === "heal") {
            playSound("heal", user.soundEnabled);
            flashEffect("heal");
          } else if (action === "hatch") {
            playSound("hatch", user.soundEnabled);
            flashEffect("happy");
            void refreshPet();
          } else if (action === "evolve") {
            playSound("evolve", user.soundEnabled);
            flashEffect("happy");
            void refreshPet();
          } else {
            playSound("confirm", user.soundEnabled);
          }
        } else {
          playSound("cancel", user.soundEnabled);
        }
      } finally {
        setIsBusy(false);
      }
    },
    [flashEffect, isBusy, refreshPet, showMessage, user.soundEnabled]
  );

  const handleCreateEgg = useCallback(
    async (name: string) => {
      const res = await fetch("/api/pet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.pet) {
        setPet(data.pet);
        setLatestMemorial(null);
        playSound("hatch", user.soundEnabled);
        showMessage(data.message ?? "¡Nuevo huevo listo!");
      } else {
        showMessage(data.error ?? "No se pudo crear el huevo.");
      }
    },
    [showMessage, user.soundEnabled]
  );

  const handleMinigameComplete = useCallback(
    async (game: MiniGameType, won: boolean, score: number) => {
      const res = await fetch("/api/pet/minigame", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, won, score }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.pet) setPet(data.pet);
      if (data.message) showMessage(data.message);
      playSound(won ? "win" : "lose", user.soundEnabled);
      if (won) flashEffect("happy");
    },
    [flashEffect, showMessage, user.soundEnabled]
  );

  const handleUpdateUser = useCallback(
    async (patch: Partial<UserPublic>) => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.user) {
        setUser(data.user);
      }
    },
    []
  );

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }, []);

  const handleDevSimulate = useCallback(
    async (
      mode: "advance_hours" | "add_xp" | "add_poop" | "make_sick" | "force_evo" | "kill"
    ) => {
      const res = await fetch("/api/dev/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.pet) setPet(data.pet);
      if (data.message) showMessage(data.message);
    },
    [showMessage]
  );

  const isPlayable = Boolean(pet && pet.status === "alive" && pet.stage !== "egg");
  const isPaused = Boolean(pet && pet.status === "paused");

  const dockItems: DockActionItem[] = useMemo(
    () => [
      { id: "meal", label: "Comida", disabled: !isPlayable || Boolean(pet?.isSleeping) },
      { id: "snack", label: "Snack", disabled: !isPlayable || Boolean(pet?.isSleeping) },
      {
        id: "clean",
        label: "Limpiar",
        disabled: !isPlayable,
        badge: pet && pet.poopCount > 0 ? pet.poopCount : undefined,
      },
      { id: "play", label: "Jugar", disabled: !isPlayable || Boolean(pet?.isSleeping) },
      {
        id: "lights",
        label: pet?.lightsOff ? "Despertar" : "Siesta",
        disabled: !isPlayable,
        active: Boolean(pet?.lightsOff),
      },
      {
        id: "heal",
        label: "Curar",
        disabled: !isPlayable,
        badge: pet?.isSick ? "!" : undefined,
      },
      {
        id: "pause",
        label: isPaused ? "Volver" : "Pausa",
        disabled: !pet || pet.status === "dead",
        active: isPaused,
      },
      { id: "bestiary", label: "Bestiario" },
    ],
    [isPaused, isPlayable, pet]
  );

  const activateDockItem = useCallback(
    (id: DockActionItem["id"]) => {
      if (id === "bestiary") {
        playSound("beep", user.soundEnabled);
        setActiveModal("bestiary");
        return;
      }
      if (id === "play") {
        if (!isPlayable || pet?.isSleeping) return;
        playSound("confirm", user.soundEnabled);
        setActiveModal("minigame");
        return;
      }
      const map: Record<string, PetActionType> = {
        meal: "feed_meal",
        snack: "feed_snack",
        clean: "clean",
        lights: "toggle_lights",
        heal: "heal",
        pause: "toggle_pause",
      };
      const action = map[id];
      if (action) void performAction(action);
    },
    [isPlayable, performAction, pet?.isSleeping, user.soundEnabled]
  );

  const handlePressA = useCallback(() => {
    vibrate(10);
    playSound("beep", user.soundEnabled);
    setSelectedIndex((prev) => (prev + 1) % dockItems.length);
  }, [dockItems.length, user.soundEnabled]);

  const handlePressB = useCallback(() => {
    vibrate(16);
    if (activeModal !== "none") return;
    if (pet?.stage === "egg" && pet.status === "alive") {
      void performAction(pet.eggProgress >= 100 ? "hatch" : "warm_egg");
      return;
    }
    if (pet?.pendingEvolutionSpeciesId && pet.status === "alive") {
      void performAction("evolve");
      return;
    }
    const item = dockItems[selectedIndex];
    if (item && !item.disabled) {
      activateDockItem(item.id);
    } else {
      playSound("cancel", user.soundEnabled);
    }
  }, [activeModal, activateDockItem, dockItems, performAction, pet, selectedIndex, user.soundEnabled]);

  const handlePressC = useCallback(() => {
    vibrate(10);
    playSound("cancel", user.soundEnabled);
    if (activeModal !== "none") {
      setActiveModal("none");
      return;
    }
    setSelectedIndex(0);
  }, [activeModal, user.soundEnabled]);

  // Atajos de teclado en escritorio
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (activeModal !== "none") {
        if (e.key === "Escape") setActiveModal("none");
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handlePressA();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + dockItems.length) % dockItems.length);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handlePressB();
      } else if (e.key === "Escape") {
        handlePressC();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, dockItems.length, handlePressA, handlePressB, handlePressC]);

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center p-3 sm:p-6 gap-4">
      <TamagotchiShell
        theme={user.shellTheme}
        items={dockItems}
        selectedIndex={selectedIndex}
        isPaused={isPaused}
        onSelectIndex={setSelectedIndex}
        onActivateItem={activateDockItem}
        onPressA={handlePressA}
        onPressB={handlePressB}
        onPressC={handlePressC}
        onOpenSettings={() => {
          playSound("beep", user.soundEnabled);
          setActiveModal("settings");
        }}
        onOpenMemorial={() => {
          playSound("beep", user.soundEnabled);
          setActiveModal("memorial");
        }}
        bestiaryProgress={`${bestiarySummary.unlockedCount}/${bestiarySummary.totalCount}`}
      >
        <PetScreen
          pet={pet}
          latestMemorial={latestMemorial}
          effect={effect}
          statusMessage={statusMessage}
          isBusy={isBusy}
          onCreateEgg={handleCreateEgg}
          onWarmEgg={() => void performAction("warm_egg")}
          onHatchEgg={() => void performAction("hatch")}
          onConfirmEvolution={() => void performAction("evolve")}
          onOpenMemorial={() => setActiveModal("memorial")}
        />
      </TamagotchiShell>

      {isDev && <DevToolsPanel onSimulate={(m) => void handleDevSimulate(m)} />}

      {activeModal === "minigame" && pet && (
        <MiniGameModal
          speciesId={pet.speciesId}
          onComplete={handleMinigameComplete}
          onClose={() => setActiveModal("none")}
        />
      )}

      {activeModal === "bestiary" && (
        <BestiaryModal onClose={() => setActiveModal("none")} />
      )}

      {activeModal === "memorial" && (
        <MemorialModal onClose={() => setActiveModal("none")} />
      )}

      {activeModal === "settings" && (
        <SettingsModal
          user={user}
          onUpdateUser={handleUpdateUser}
          onLogout={handleLogout}
          onClose={() => setActiveModal("none")}
        />
      )}
    </main>
  );
}
