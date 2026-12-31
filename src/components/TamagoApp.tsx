"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { playSound } from "@/lib/audio";
import { vibrate } from "@/lib/haptics";
import { getNeeds } from "@/lib/game/mood";
import { SHELL_THEMES } from "@/lib/themes";
import type {
  EggLineageChoice,
  MemorialEntryDTO,
  MiniGameType,
  PetActionType,
  PetDTO,
  UserPublic,
} from "@/lib/game/types";
import { BestiaryModal } from "./BestiaryModal";
import { DevToolsPanel } from "./DevToolsPanel";
import { HelpModal } from "./HelpModal";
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

type ActiveModal = "none" | "minigame" | "bestiary" | "memorial" | "settings" | "help";

/** Posición del cursor A/B/C cuando apunta al botón dentro de la pantalla. */
const CTA_INDEX = -1;

const NETWORK_ERROR = "Sin conexión con Tamago. No se guardó.";

async function requestJson(url: string, method: string, body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 401) window.location.href = "/";
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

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
  const [error, setError] = useState<{ text: string; retry?: () => void } | null>(null);
  const [offline, setOffline] = useState(false);
  const [effect, setEffect] = useState<
    "none" | "feed_meal" | "feed_snack" | "clean" | "heal" | "happy"
  >("none");
  const [isBusy, setIsBusy] = useState(false);
  const msgTimerRef = useRef<number | null>(null);
  const effectTimerRef = useRef<number | null>(null);

  const showMessage = useCallback((msg: string) => {
    setError(null);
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
      if (!res.ok) {
        setOffline(true);
        return;
      }
      setOffline(false);
      const data = await res.json();
      setPet(data.pet ?? null);
      setLatestMemorial(data.latestMemorial ?? null);
      if (data.bestiarySummary) {
        setBestiarySummary(data.bestiarySummary);
      }
    } catch {
      setOffline(true);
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
    const onOnline = () => void refreshPet();
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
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

  // Reintentar debe usar la versión vigente, no la que falló.
  const performActionRef = useRef<(action: PetActionType) => Promise<void>>(async () => {});

  const performAction = useCallback(
    async (action: PetActionType) => {
      if (isBusy) return;
      setIsBusy(true);
      vibrate(14);
      try {
        const { ok, data } = await requestJson("/api/pet/action", "POST", { action });
        if (!ok) {
          playSound("cancel", user.soundEnabled);
          setError({
            text: data.error ?? "No se pudo completar la acción.",
            retry: () => void performActionRef.current(action),
          });
          return;
        }
        setOffline(false);
        setError(null);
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
      } catch {
        playSound("cancel", user.soundEnabled);
        setOffline(true);
        setError({ text: NETWORK_ERROR, retry: () => void performActionRef.current(action) });
      } finally {
        setIsBusy(false);
      }
    },
    [flashEffect, isBusy, refreshPet, showMessage, user.soundEnabled]
  );

  useEffect(() => {
    performActionRef.current = performAction;
  }, [performAction]);

  const handleCreateEgg = useCallback(
    async (name: string, eggLineage: EggLineageChoice): Promise<boolean> => {
      setError(null);
      try {
        const { ok, data } = await requestJson("/api/pet", "POST", { name, eggLineage });
        if (ok && data.pet) {
          setPet(data.pet);
          setLatestMemorial(null);
          playSound("hatch", user.soundEnabled);
          showMessage(data.message ?? "¡Nuevo huevo listo!");
          return true;
        }
        setError({ text: data.error ?? "No se pudo crear el huevo. Inténtalo de nuevo." });
      } catch {
        setError({ text: "Sin conexión. Tu nombre sigue aquí: inténtalo de nuevo." });
      }
      return false;
    },
    [showMessage, user.soundEnabled]
  );

  const handleMinigameComplete = useCallback(
    async (game: MiniGameType, won: boolean, score: number) => {
      const save = async (): Promise<void> => {
        try {
          const { ok, data } = await requestJson("/api/pet/minigame", "POST", { game, won, score });
          if (!ok) {
            setError({
              text: data.error ?? "No se guardó el resultado del juego.",
              retry: () => void save(),
            });
            return;
          }
          setOffline(false);
          setError(null);
          if (data.pet) setPet(data.pet);
          if (data.message) showMessage(data.message);
          playSound(won ? "win" : "lose", user.soundEnabled);
          if (won) flashEffect("happy");
        } catch {
          setOffline(true);
          setError({
            text: "Sin conexión. No se guardó el resultado del juego.",
            retry: () => void save(),
          });
        }
      };
      await save();
    },
    [flashEffect, showMessage, user.soundEnabled]
  );

  const handleUpdateUser = useCallback(
    async (patch: Partial<UserPublic>): Promise<boolean> => {
      try {
        const { ok, data } = await requestJson("/api/settings", "PATCH", patch);
        if (!ok || !data.user) return false;
        setUser(data.user);
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const handleLogout = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) return false;
      window.location.href = "/";
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleDevSimulate = useCallback(
    async (
      mode: "advance_hours" | "add_xp" | "add_poop" | "make_sick" | "force_evo" | "kill"
    ) => {
      const { data } = await requestJson("/api/dev/simulate", "POST", { mode }).catch(() => ({
        data: { message: NETWORK_ERROR } as Record<string, never> & { message: string },
      }));
      if (data.pet) setPet(data.pet);
      if (data.message) showMessage(data.message);
    },
    [showMessage]
  );

  const isPlayable = Boolean(pet && pet.status === "alive" && pet.stage !== "egg");
  const isPaused = Boolean(pet && pet.status === "paused");

  const hasCta = Boolean(
    pet && pet.status === "alive" && (pet.stage === "egg" || pet.pendingEvolutionSpeciesId)
  );
  // Cuando aparece un botón en pantalla, B lo pulsa; con A/C se sigue llegando al resto.
  useEffect(() => {
    setSelectedIndex(hasCta ? CTA_INDEX : 0);
  }, [hasCta]);
  const cursor = hasCta ? selectedIndex : Math.max(0, selectedIndex);

  const dockItems: DockActionItem[] = useMemo(
    () => {
      const needed = new Set(pet ? getNeeds(pet).map((n) => n.action) : []);
      return [
      {
        id: "meal",
        label: "Comida",
        disabled: !isPlayable || Boolean(pet?.isSleeping),
        badge: needed.has("meal") ? "!" : undefined,
      },
      { id: "snack", label: "Snack", disabled: !isPlayable || Boolean(pet?.isSleeping) },
      {
        id: "clean",
        label: "Limpiar",
        disabled: !isPlayable,
        badge: pet && pet.poopCount > 0 ? pet.poopCount : needed.has("clean") ? "!" : undefined,
      },
      {
        id: "play",
        label: "Jugar",
        disabled: !isPlayable || Boolean(pet?.isSleeping),
        badge: needed.has("play") ? "!" : undefined,
      },
      {
        id: "lights",
        label: pet?.lightsOff ? "Despertar" : "Siesta",
        disabled: !isPlayable,
        active: Boolean(pet?.lightsOff),
        badge: needed.has("lights") ? "!" : undefined,
      },
      {
        id: "heal",
        label: "Curar",
        disabled: !isPlayable,
        badge: needed.has("heal") ? "!" : undefined,
      },
      {
        id: "pause",
        label: isPaused ? "Volver" : "Pausa",
        disabled: !pet || pet.status === "dead",
        active: isPaused,
      },
      { id: "bestiary", label: "Bestiario" },
      ];
    },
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

  const moveCursor = useCallback(
    (step: 1 | -1) => {
      const first = hasCta ? CTA_INDEX : 0;
      const count = dockItems.length - first;
      const next = ((cursor - first + step + count) % count) + first;
      setSelectedIndex(next);
      // Si el foco del teclado estaba en el dock, acompaña al cursor.
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.dataset.dockIndex !== undefined) {
        const target = document.querySelector<HTMLButtonElement>(
          `[data-dock-index="${next}"]:not(:disabled)`
        );
        if (target) target.focus();
        else active.blur();
      }
    },
    [cursor, dockItems.length, hasCta]
  );

  const handlePressA = useCallback(() => {
    vibrate(10);
    playSound("beep", user.soundEnabled);
    moveCursor(1);
  }, [moveCursor, user.soundEnabled]);

  const handlePressC = useCallback(() => {
    vibrate(10);
    playSound("beep", user.soundEnabled);
    moveCursor(-1);
  }, [moveCursor, user.soundEnabled]);

  const handlePressB = useCallback(() => {
    vibrate(16);
    if (cursor === CTA_INDEX && pet) {
      if (pet.stage !== "egg") void performAction("evolve");
      else void performAction(pet.eggProgress >= 100 ? "hatch" : "warm_egg");
      return;
    }
    const item = dockItems[cursor];
    if (!item) return;
    if (!item.disabled) {
      activateDockItem(item.id);
      return;
    }
    playSound("cancel", user.soundEnabled);
    if (!pet || pet.status === "dead") showMessage("Primero incuba un huevo.");
    else if (pet.status === "paused") showMessage("Está en la Guardería. Pulsa Volver.");
    else if (pet.stage === "egg") showMessage("Primero tiene que nacer.");
    else if (pet.isSleeping) showMessage("Shh... está durmiendo.");
  }, [activateDockItem, cursor, dockItems, performAction, pet, showMessage, user.soundEnabled]);

  // Atajos de teclado en escritorio
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (activeModal !== "none" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handlePressA();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePressC();
      } else if (e.key === "Enter" || e.key === " ") {
        // Con un botón o enlace enfocado, Enter y Espacio son suyos.
        if (target?.closest("button, a, summary")) return;
        e.preventDefault();
        if (!e.repeat) handlePressB();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, handlePressA, handlePressB, handlePressC]);

  const themeCfg = SHELL_THEMES[user.shellTheme] ?? SHELL_THEMES.sakura;
  const openModal = (modal: ActiveModal) => {
    playSound("beep", user.soundEnabled);
    setActiveModal(modal);
  };

  return (
    <main
      className="min-h-dvh flex flex-col items-center justify-center p-3 sm:p-5 wide:p-2 compact:p-1 tiny:p-0.5 gap-4"
      style={
        {
          "--bezel": themeCfg.bezelBg,
          "--shell-border": themeCfg.shellBorder,
        } as CSSProperties
      }
    >
      <TamagotchiShell
        theme={user.shellTheme}
        items={dockItems}
        selectedIndex={cursor}
        isPaused={isPaused}
        onSelectIndex={setSelectedIndex}
        onActivateItem={activateDockItem}
        onPressA={handlePressA}
        onPressB={handlePressB}
        onPressC={handlePressC}
        onOpenSettings={() => openModal("settings")}
        onOpenMemorial={() => openModal("memorial")}
        onOpenHelp={() => openModal("help")}
        bestiaryProgress={`${bestiarySummary.unlockedCount}/${bestiarySummary.totalCount}`}
      >
        <PetScreen
          pet={pet}
          latestMemorial={latestMemorial}
          effect={effect}
          statusMessage={statusMessage}
          error={error}
          offline={offline}
          ctaSelected={cursor === CTA_INDEX}
          isBusy={isBusy}
          onCreateEgg={handleCreateEgg}
          onWarmEgg={() => void performAction("warm_egg")}
          onHatchEgg={() => void performAction("hatch")}
          onConfirmEvolution={() => void performAction("evolve")}
          onOpenMemorial={() => openModal("memorial")}
          onOpenHelp={() => openModal("help")}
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

      {activeModal === "help" && <HelpModal onClose={() => setActiveModal("none")} />}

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
