"use client";

import { Info, Mic, Sparkles, Swords } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { playSound, rememberSoundOn } from "@/lib/audio";
import { vibrate } from "@/lib/haptics";
import { getMood, getNeeds, MOOD_LABELS } from "@/lib/game/mood";
import {
  getOnboardingStep,
  hasSeenDaycareIntro,
  INITIAL_ONBOARDING,
  markDaycareIntroSeen,
  readOnboarding,
  saveOnboarding,
  type OnboardingState,
} from "@/lib/game/onboarding";
import { readBatterySaver, saveBatterySaver } from "@/lib/graphics";
import { usePwa } from "@/lib/pwa";
import { getEggSpeciesIdForLineage, getSpecies } from "@/lib/game/species";
import { getLocalHour } from "@/lib/game/simulation";
import { SHELL_THEMES } from "@/lib/themes";
import { dayKey, getWeather } from "@/lib/game/calendar";
import { getWeatherBonus, type ForageKind } from "@/lib/game/weather-effects";
import { HOME_ISLAND, ISLANDS, type IslandId } from "@/lib/world/island-list";
import { isAway, isBack } from "@/lib/world/sanctuary";
import type { Felt, Heard } from "@/lib/senses";
import { knownTricks, TRICK_GOAL, TRICKS, type TrickId } from "@/lib/game/tricks";
import { ACTIVITY_TEXT, type Activity } from "@/lib/world/friends";
import type { DeathPhase } from "@/lib/world/death-timing";
import type { EvolvePhase, World, WorldAction, WorldState } from "@/lib/world/world";
import type {
  EggLineageChoice,
  MemorialEntryDTO,
  MiniGameType,
  PetActionType,
  PetDTO,
  ProgressDTO,
  UserPublic,
} from "@/lib/game/types";
import type { AwayDTO } from "@/lib/game/away";
import { EXTREME_PRIZE } from "@/lib/game/pace";
import { AlbumModal } from "./AlbumModal";
import { AwayModal } from "./AwayModal";
import { BagModal } from "./BagModal";
import { BestiaryModal } from "./BestiaryModal";
import { ChallengerDuelModal } from "./ChallengerDuelModal";
import { DaycareIntroModal } from "./DaycareIntroModal";
import { DiaryModal } from "./DiaryModal";
import { DevToolsPanel, type DevSimMode } from "./DevToolsPanel";
import { FriendsModal } from "./FriendsModal";
import { HelpModal } from "./HelpModal";
import {
  Bubble,
  CareDock,
  EggDock,
  ErrorNotice,
  NewEggSheet,
  PetCard,
  Rail,
  type CareId,
  type RailId,
} from "./Hud";
import { MemorialModal } from "./MemorialModal";
import { MiniGameModal } from "./minigames/MiniGameModal";
import type { Send } from "./game-ui";
import { MissionsModal } from "./MissionsModal";
import { EvolutionModal } from "./EvolutionModal";
import { MoreModal } from "./MoreModal";
import { OnboardingGuide } from "./OnboardingGuide";
import { PetModal } from "./PetModal";
import { PhotoMode } from "./PhotoMode";
import { PushPromptBanner } from "./PushPromptBanner";
import { SanctuaryModal } from "./SanctuaryModal";
import { SettingsModal } from "./SettingsModal";
import { TravelModal } from "./TravelModal";
import { TricksModal } from "./TricksModal";
import { useSenses } from "./useSenses";
import { useGameAudio } from "./useGameAudio";
import { WorldView, type ActionPulse } from "./WorldView";

interface TamagoAppProps {
  initialUser: UserPublic;
  initialPet: PetDTO | null;
  initialAway: AwayDTO | null;
  initialProgress: ProgressDTO;
  initialLatestMemorial: MemorialEntryDTO | null;
  initialBestiarySummary: { unlockedCount: number; totalCount: number };
  isDev: boolean;
}

type ActiveModal =
  | "none"
  | "minigame"
  | "travel"
  | "missions"
  | "bag"
  | "tricks"
  | "pet"
  | "evolution"
  | "more"
  | "friends"
  | "diary"
  | "sanctuary"
  | "album"
  | "bestiary"
  | "memorial"
  | "settings"
  | "help"
  | "daycare_intro"
  | "duel"
  | "away";

/** Datos que acompañan a algunas acciones. */
interface ActionExtra {
  itemId?: string;
  island?: IslandId;
  trick?: TrickId;
}

/** Tiempo mínimo entre mimos que cuentan: el resto son solo cosquillas. */
const PETTING_MS = 4000;
/** Las amistades juegan a menudo, pero solo cuenta un rato cada minuto. */
const PLAYDATE_MS = 60_000;
/** Cada cuánto se apunta que el jugador la está viendo. */
const SEEN_MS = 5 * 60_000;
/** Cuánto se ofrece repetir la práctica. */
const AGAIN_MS = 15_000;

/** Hora de la última muerte ya despedida en este dispositivo. */
const MOURNED_KEY = "tamago-mourned";

/** Ya se despidió de ella. Antes se guardaba la hora de la muerte en vez de la mascota. */
const wasMourned = (saved: string, pet: { id: string; diedAt: string }) =>
  saved === pet.id || (/^\d+$/.test(saved) && new Date(pet.diedAt).getTime() <= Number(saved) + 2000);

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
  initialAway,
  initialProgress,
  initialLatestMemorial,
  initialBestiarySummary,
  isDev,
}: TamagoAppProps) {
  const [user, setUser] = useState<UserPublic>(initialUser);
  const [pet, setPet] = useState<PetDTO | null>(initialPet);
  const [away, setAway] = useState<AwayDTO | null>(initialAway);
  const lastSeen = useRef(0);
  /** Ausencia ya leída: una respuesta que venía de camino no la vuelve a abrir. */
  const readAway = useRef<string | null>(null);
  const [latestMemorial, setLatestMemorial] = useState<MemorialEntryDTO | null>(
    initialLatestMemorial
  );
  const [bestiarySummary, setBestiarySummary] = useState(initialBestiarySummary);
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; retry?: () => void } | null>(null);
  const [offline, setOffline] = useState(false);
  const [batterySaver, setBatterySaver] = useState(false);
  const [onboarding, setOnboarding] = useState<OnboardingState>(INITIAL_ONBOARDING);
  const [daycareIntroSeen, setDaycareIntroSeen] = useState(true);
  const pwa = usePwa();
  const [pulse, setPulse] = useState<ActionPulse | null>(null);
  const [lineage, setLineage] = useState<EggLineageChoice>("random");
  const [progress, setProgress] = useState<ProgressDTO>(initialProgress);
  const [eggId, setEggId] = useState<string | null>(null);
  const [photo, setPhoto] = useState(false);
  const [graduating, setGraduating] = useState(false);
  /** Mientras dura la fiesta, la mascota sigue en pantalla aunque ya no sea la activa. */
  const holdRef = useRef(false);
  const afterParty = useRef<ProgressDTO | null>(null);
  const shownPage = useRef<string | null>(null);
  const lastPetting = useRef(0);
  const lastPlaydate = useRef(0);
  /** Está dentro de la casa. La isla en la que vive no cambia. */
  const [indoors, setIndoors] = useState(false);
  /** Truco a medio aprender que se acaba de practicar. */
  const [again, setAgain] = useState<TrickId | null>(null);
  const worldRef = useRef<World | null>(null);
  const [hour, setHour] = useState(12);
  /** Se actualiza cada minuto: decide qué graduadas siguen de viaje. */
  const [clock, setClock] = useState(0);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [sceneBusy, setSceneBusy] = useState(false);
  const actionBusy = isBusy || sceneBusy;
  const msgTimerRef = useRef<number | null>(null);

  const showMessage = useCallback((msg: string) => {
    setError(null);
    setStatusMessage(msg);
    if (msgTimerRef.current) window.clearTimeout(msgTimerRef.current);
    msgTimerRef.current = window.setTimeout(() => setStatusMessage(null), 3600);
  }, []);

  useEffect(() => {
    setBatterySaver(readBatterySaver());
    setOnboarding(readOnboarding());
    setDaycareIntroSeen(hasSeenDaycareIntro());
  }, []);

  useEffect(() => {
    if (pwa.reconnected) showMessage("Conexión recuperada.");
  }, [pwa.reconnected, showMessage]);

  const updateOnboarding = useCallback((patch: Partial<OnboardingState>, finished = false) => {
    setOnboarding((prev) => {
      if (prev.status !== "active") return prev;
      const next: OnboardingState = { ...prev, ...patch };
      saveOnboarding(next);
      if (finished) showMessage("¡Ya dominas los cuidados de Tamago!");
      return next;
    });
  }, [showMessage]);

  const toggleBatterySaver = useCallback((on: boolean) => {
    setBatterySaver(on);
    saveBatterySaver(on);
  }, []);

  const animate = useCallback((action: WorldAction) => {
    setPulse((prev) => ({ id: (prev?.id ?? 0) + 1, action }));
  }, []);

  /** Actualiza la partida con lo que haya devuelto el servidor. */
  const absorb = useCallback((data: { pet?: PetDTO | null; progress?: ProgressDTO }) => {
    if (data.progress) {
      setProgress(data.progress);
      setClock(Date.now());
    }
    if (data.pet !== undefined && !holdRef.current) setPet(data.pet);
  }, []);

  const send = useCallback<Send>(
    async (url, body) => {
      try {
        const { ok, data } = await requestJson(url, "POST", body);
        absorb(data);
        setOffline(false);
        const done = ok && data.ok !== false;
        const { op, itemId } = body as { op?: string; itemId?: string | null };
        playSound(!done ? "cancel" : op === "buy" ? "buy" : op === "claim" ? "gift" : op === "place" ? (itemId ? "place" : "close") : op === "craft" ? "badge" : op === "welcome" ? "gift" : "sparkle");
        return { ok: done, haul: data.haul, message: data.message ?? data.error ?? (done ? "" : "No se pudo completar. Inténtalo de nuevo.") };
      } catch {
        setOffline(true);
        playSound("cancel");
        return { ok: false, message: NETWORK_ERROR };
      }
    },
    [absorb]
  );

  // La luz sigue la hora del jugador; con el día nuevo cambian misiones, tiempo y fiestas.
  const progressDay = progress.day;
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setHour(getLocalHour(now, user.timezone));
      setClock(now.getTime());
      if (dayKey(now, user.timezone) === progressDay) return;
      void fetch("/api/progress", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => data && absorb(data))
        .catch(() => { });
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [absorb, progressDay, user.timezone]);

  const sendSeen = useCallback((ack = false) => {
    lastSeen.current = Date.now();
    void fetch("/api/pet/seen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ack }),
      keepalive: true,
    }).catch(() => { });
  }, []);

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
      if (holdRef.current) return;
      setPet(data.pet ?? null);
      const missed: AwayDTO | null = data.away ?? null;
      if (document.visibilityState === "visible") {
        if (missed && missed.since !== readAway.current) setAway(missed);
        else if (!missed && data.pet && Date.now() - lastSeen.current > SEEN_MS) sendSeen();
      }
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
      navigator.serviceWorker.register("/sw.js").catch(() => { });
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
        .catch(() => { });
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
      } else {
        sendSeen();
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
  }, [refreshPet, sendSeen]);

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
  const performActionRef = useRef<(action: PetActionType, extra?: ActionExtra) => Promise<void>>(async () => { });

  const performAction = useCallback(
    async (action: PetActionType, extra: ActionExtra = {}) => {
      if (actionBusy) return;
      setIsBusy(true);
      vibrate(14);
      try {
        const { ok, data } = await requestJson("/api/pet/action", "POST", { action, ...extra });
        if (!ok) {
          playSound("cancel");
          setError({
            text: data.error ?? "No se pudo completar la acción.",
            retry: () => void performActionRef.current(action, extra),
          });
          return;
        }
        setOffline(false);
        setError(null);
        if (data.ok && action === "graduate") {
          holdRef.current = true;
          setGraduating(true);
          // Ya es residente: si se mostrara ahora, saldría dos veces.
          afterParty.current = data.progress ?? null;
          playSound("graduate");
          animate("graduate");
          return;
        }
        absorb(data);
        // La evolución se cuenta sola, al ritmo de la escena.
        if (data.message && !(data.ok && action === "evolve")) showMessage(data.message);

        if (data.ok) {
          if (data.overfed) {
            playSound("cancel");
            animate("refuse");
          } else if (action === "feed_meal") {
            updateOnboarding({ fed: true });
            animate("feed_meal");
          } else if (action === "feed_snack") {
            updateOnboarding({ fed: true });
            animate("feed_snack");
          } else if (action === "clean") {
            if ((data.pet?.poopCount ?? 0) === 0) animate("clean");
          } else if (action === "use_item" && extra.itemId) {
            const potion = extra.itemId === "vitaminas";
            if (extra.itemId === "peluche") playSound("sparkle");
            animate(potion ? "heal" : extra.itemId === "peluche" ? "happy" : `item:${extra.itemId}`);
          } else if (action === "trick" && extra.trick) {
            const book = (data.progress as ProgressDTO | undefined)?.tricks[data.pet?.id ?? ""];
            const points = book?.[extra.trick] ?? 0;
            animate(`trick:${extra.trick}:${points / TRICK_GOAL}`);
            setAgain(points < TRICK_GOAL ? extra.trick : null);
          } else if (action === "heal") {
            animate("heal");
          } else if (action === "hatch") {
            void refreshPet();
          } else if (action === "evolve") {
            void refreshPet();
          } else {
            // Viajar, dar calor y apagar la luz ya suenan en la escena.
            if (action === "toggle_pause") playSound("pause");
            else if (action === "collect_egg") playSound("gift");
            else if (action === "equip") playSound("wear");
            if (action === "warm_egg") animate("warm");
          }
        } else {
          playSound("cancel");
          if (
            (action === "feed_meal" || action === "feed_snack" || action === "use_item") &&
            data.pet?.status === "alive" &&
            !data.pet?.isSleeping
          ) {
            animate("refuse");
          }
        }
      } catch {
        playSound("cancel");
        setOffline(true);
        setError({ text: NETWORK_ERROR, retry: () => void performActionRef.current(action, extra) });
      } finally {
        setIsBusy(false);
      }
    },
    [absorb, actionBusy, animate, refreshPet, showMessage, updateOnboarding]
  );

  useEffect(() => {
    performActionRef.current = performAction;
  }, [performAction]);

  const handleCreateEgg = useCallback(
    async (name: string): Promise<boolean> => {
      setError(null);
      try {
        const { ok, data } = await requestJson("/api/pet", "POST", eggId ? { name, eggId } : { name, eggLineage: lineage });
        if (ok && data.pet) {
          absorb(data);
          setEggId(null);
          setLatestMemorial(null);
          playSound("egg");
          showMessage(data.message ?? "¡Nuevo huevo listo!");
          return true;
        }
        setError({ text: data.error ?? "No se pudo crear el huevo. Inténtalo de nuevo." });
      } catch {
        setError({ text: "Sin conexión. Tu nombre sigue aquí: inténtalo de nuevo." });
      }
      return false;
    },
    [absorb, eggId, lineage, showMessage]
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
          absorb(data);
          if (data.message) showMessage(data.message);
          playSound(won ? "win" : "lose");
          // Jugar le quita el enfado, gane o pierda.
          animate(won ? "happy" : "played");
          if (onboarding.status === "active") updateOnboarding({ played: true, status: "done" }, true);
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
    [absorb, animate, onboarding.status, showMessage, updateOnboarding]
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
      const registration = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
      const subscription = await registration?.pushManager?.getSubscription().catch(() => null);
      const { ok } = await requestJson("/api/auth/logout", "POST", { endpoint: subscription?.endpoint });
      if (!ok) return false;
      await subscription?.unsubscribe().catch(() => false);
      window.location.href = "/";
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleDevSimulate = useCallback(
    async (mode: DevSimMode, extra?: { speciesId?: string }) => {
      const { ok, data } = await requestJson("/api/dev/simulate", "POST", {
        mode,
        ...extra,
      }).catch(() => ({
        ok: false,
        data: { message: NETWORK_ERROR } as Record<string, never> & { message: string },
      }));
      absorb(data);
      const feedback = data.message ?? data.error;
      if (feedback) showMessage(feedback);
      if (ok && data.ok !== false && mode === "write_diary") {
        shownPage.current = data.progress?.diary?.day ?? null;
        setActiveModal("diary");
      }
      if (mode === "set_species") void refreshPet();
    },
    [absorb, refreshPet, showMessage]
  );

  const handleCare = useCallback(
    (id: CareId) => {
      if (id === "play") {
        setActiveModal("minigame");
        return;
      }
      const actions: Record<Exclude<CareId, "play">, PetActionType> = {
        meal: "feed_meal",
        snack: "feed_snack",
        clean: "clean",
        lights: "toggle_lights",
        heal: "heal",
      };
      void performAction(actions[id]);
    },
    [performAction]
  );

  const openModal = useCallback(
    (modal: ActiveModal) => {
      setActiveModal(modal);
    },
    []
  );

  const handleRail = useCallback(
    (id: RailId) => {
      if (id === "pause") void performAction("toggle_pause");
      else if (id === "photo") setPhoto(true);
      else openModal(id);
    },
    [openModal, performAction]
  );

  const alive = pet && pet.status !== "dead" ? pet : null;
  const isPaused = alive?.status === "paused";
  useEffect(() => {
    if (!isPaused || !alive || daycareIntroSeen || activeModal !== "none") return;
    markDaycareIntroSeen();
    setDaycareIntroSeen(true);
    setActiveModal("daycare_intro");
  }, [activeModal, alive, daycareIntroSeen, isPaused]);
  const isEgg = alive?.stage === "egg";
  const canCare = Boolean(alive && !isPaused && !isEgg);
  const evoReady = Boolean(canCare && alive?.pendingEvolutionSpeciesId);
  const need = alive ? getNeeds(alive)[0] : undefined;
  const farewell = alive
    ? null
    : pet?.status === "dead"
      ? {
        id: pet.id,
        palette: pet.palette,
        hat: pet.hat,
        island: pet.island,
        name: pet.name,
        deathCause: pet.deathCause ?? "Descuido prolongado",
        speciesId: pet.speciesId,
        stage: pet.stage,
        daysLived: pet.ageDays,
        diedAt: pet.diedAt ?? pet.lastSimulatedAt,
      }
      : latestMemorial;

  // La despedida se ve una vez por muerte, también si ocurrió con la app cerrada.
  const [mourned, setMourned] = useState<string | null>(null);
  useEffect(() => {
    let saved = "";
    try {
      saved = window.localStorage.getItem(MOURNED_KEY) ?? "";
    } catch {
      // Sin almacenamiento se verá de nuevo al recargar.
    }
    setMourned(saved);
  }, []);
  const unseen = Boolean(farewell && farewell.stage !== "egg");
  const departed = unseen && mourned !== null && !wasMourned(mourned, farewell!) ? farewell : null;
  /** Despedida que el jugador ya ha empezado. Hasta entonces, la mascota le espera. */
  const [attended, setAttended] = useState<string | null>(null);
  const waiting = departed !== null && attended !== departed.id;
  const [deathPhase, setDeathPhase] = useState<DeathPhase | null>(null);
  const finishFarewell = () => {
    if (!farewell) return;
    setMourned(farewell.id);
    setDeathPhase(null);
    try {
      window.localStorage.setItem(MOURNED_KEY, farewell.id);
    } catch {
      // Igual que arriba.
    }
  };
  const handleDeath = (phase: DeathPhase) => {
    if (phase === "end") return finishFarewell();
    setDeathPhase(phase);
    const sounds = { fall: "heartbeats", still: "collapse", soul: "soul", grave: "bell" } as const;
    playSound(sounds[phase]);
    if (phase === "still") vibrate(120);
  };
  const storedEgg = alive ? null : (progress.eggs.find((e) => e.id === eggId) ?? null);
  const homeIsland: IslandId = departed
    ? (departed.island ?? HOME_ISLAND[getSpecies(departed.speciesId).lineage])
    : alive
      ? alive.speciesId === "egg"
        ? "pradera"
        : HOME_ISLAND[getSpecies(alive.speciesId).lineage]
      : storedEgg
        ? HOME_ISLAND[getSpecies(storedEgg.speciesId).lineage]
        : lineage === "random"
          ? "pradera"
          : HOME_ISLAND[lineage];
  const outside: IslandId = isPaused ? "guarderia" : (alive?.island ?? homeIsland);
  const island: IslandId = indoors && alive && !isPaused ? "casa" : outside;
  const hasFarewell = Boolean(farewell);
  const lostSpecies = departed?.speciesId;
  const lostStage = departed?.stage;
  const lostId = departed?.id;
  const lostPalette = departed?.palette;
  const lostHat = departed?.hat;
  const lostSick = departed?.deathCause === "Enfermedad sin tratar";

  const { decor, residents, tricks } = progress;
  const surroundings = useMemo(
    () => ({
      day: progressDay,
      decor: decor.filter((d) => d.island === island),
      // Las vecinas de la isla también entran en casa.
      residents: residents.filter((r) => r.island === outside && !isAway(r, clock)).map((r) => ({ ...r, tricks: knownTricks(tricks[r.id]) })),
      challenger: progress.challenger,
      forage: (() => {
        const w = getWeather(progressDay, island);
        const wb = getWeatherBonus(w);
        if (wb.forageKind === "mushroom") {
          const remaining = Math.max(0, progress.weatherForage.mushroomsMax - progress.weatherForage.mushrooms);
          return remaining > 0 ? { kind: "mushroom" as const, remaining } : null;
        }
        if (wb.forageKind === "star") {
          const remaining = Math.max(0, progress.weatherForage.starsMax - progress.weatherForage.stars);
          return remaining > 0 ? { kind: "star" as const, remaining } : null;
        }
        return null;
      })(),
      treasuresRemaining:
        island !== "casa" && island !== "guarderia" && progress.treasures
          ? Math.max(0, progress.treasures.dailyCap - (progress.treasures.dailyFoundByIsland[island] ?? 0))
          : 0,
    }),
    [clock, decor, island, outside, progress.challenger, progress.treasures, progress.weatherForage, progressDay, residents, tricks]
  );
  const world = useMemo<WorldState>(
    () => lostSpecies && lostStage ? {
      island,
      petId: lostId ?? null,
      palette: lostPalette,
      hat: lostHat,
      speciesId: lostSpecies,
      stage: lostStage,
      mood: lostSick ? "sick" : "sad",
      asleep: false,
      paused: false,
      eggProgress: 100,
      evoReady: false,
      poops: 0,
      grave: false,
      dying: !waiting,
      waiting,
      hour,
      ...surroundings,
    } : ({
      island,
      petId: alive?.id ?? `nuevo-${storedEgg?.id ?? lineage}`,
      palette: alive?.palette ?? storedEgg?.palette ?? "normal",
      hat: alive?.hat ?? null,
      trait: alive?.trait ?? null,
      tricks: alive ? knownTricks(tricks[alive.id]) : [],
      nestEgg: alive?.nestEgg && !isPaused ? getEggSpeciesIdForLineage(getSpecies(alive.speciesId).lineage) : null,
      speciesId: alive?.speciesId ?? storedEgg?.speciesId ?? (lineage === "random" ? "egg" : getEggSpeciesIdForLineage(lineage)),
      stage: alive?.stage ?? "egg",
      mood: alive ? getMood(alive) : "neutral",
      asleep: Boolean(alive?.isSleeping && !isPaused),
      paused: Boolean(isPaused),
      eggProgress: alive?.eggProgress ?? 0,
      craving: canCare ? ((alive?.happiness ?? 100) < 45 ? 1.7 : 1) : undefined,
      evoReady,
      poops: isPaused ? 0 : (alive?.poopCount ?? 0),
      grave: hasFarewell,
      hour,
      ...surroundings,
    }),
    [alive, evoReady, hasFarewell, hour, island, isPaused, lineage, lostHat, lostId, lostPalette, lostSick, lostSpecies, lostStage, storedEgg, surroundings, tricks, waiting]
  );

  const [dark, setDark] = useState(false);
  const [evolving, setEvolving] = useState<EvolvePhase | null>(null);
  const handleEvolve = (phase: EvolvePhase) => {
    setEvolving(phase === "end" ? null : phase);
    if (phase === "start") playSound("evolving");
    if (phase === "reveal") {
      playSound("evolve");
      vibrate(60);
    }
  };
  const tags = offline || !pwa.isOnline ? ["Sin conexión"] : [];

  // Atajos: del 1 al 6, en el orden de la barra.
  useEffect(() => {
    if (!canCare || evolving || photo || graduating) return;
    const keys: CareId[] = ["meal", "snack", "play", "clean", "lights", "heal"];
    function onKey(e: KeyboardEvent) {
      if (activeModal !== "none" || actionBusy || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
      const id = keys[Number(e.key) - 1];
      if (!id || (pet?.isSleeping && (id === "meal" || id === "snack" || id === "play"))) return;
      handleCare(id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actionBusy, activeModal, canCare, evolving, graduating, handleCare, pet?.isSleeping, photo]);

  const travel = (id: IslandId) => {
    setActiveModal("none");
    setIndoors(id === "casa");
    if (id !== "casa" && id !== outside) void performAction("travel", { island: id });
  };

  /** Tocarla siempre hace gracia; de vez en cuando además suma vínculo. */
  const handlePetting = () => {
    vibrate(12);
    const now = Date.now();
    // Tocar o acariciar el huevo también le da calor.
    if (isEgg && alive && !isPaused && !photo && !actionBusy) {
      if (now - lastPetting.current < PETTING_MS * 2) return;
      lastPetting.current = now;
      if (alive.eggProgress < 100) void performAction("warm_egg");
      return;
    }
    if (!canCare || pet?.isSleeping || photo || now - lastPetting.current < PETTING_MS) return;
    lastPetting.current = now;
    if (onboarding.status === "active" && !onboarding.fed) updateOnboarding({ fed: true });
    void requestJson("/api/pet/action", "POST", { action: "pet" })
      .then(({ ok, data }) => ok && absorb(data))
      .catch(() => { });
  };

  const handleBallCatch = () => {
    showMessage("¡Buen atrape!");
    handlePetting();
    if (onboarding.status === "active") updateOnboarding({ played: true, status: "done" }, true);
  };

  /** Contestarle o moverla cuenta como un mimo. */
  const senses = useSenses({
    onHeard: (what: Heard) => {
      if (!canCare || activeModal !== "none" || !worldRef.current?.hear(what)) return;
      if (what === "grito") showMessage("¡Qué susto!");
      else handlePetting();
    },
    onFelt: (what: Felt) => {
      if (activeModal !== "none" || !worldRef.current?.feel(what)) return;
      if (what === "sacudida") showMessage("¡Que me mareo!");
      else handlePetting();
    },
    onTilt: (tilt) => worldRef.current?.setTilt(tilt),
  });

  const currentWeather = getWeather(progressDay, island);
  const weatherBonus = getWeatherBonus(currentWeather);
  const challengerHere = Boolean(
    canCare &&
    !isEgg &&
    island !== "casa" &&
    island !== "guarderia" &&
    !progress.challenger.doneToday &&
    progress.challenger.island === island
  );

  const handleForage = async (kind: ForageKind) => {
    try {
      const { ok, data } = await requestJson("/api/forage", "POST", { kind });
      if (ok && data.ok) {
        absorb(data);
        if (data.message) showMessage(data.message);
        playSound("coin");
      } else if (data.error) {
        showMessage(data.error);
      }
    } catch {
      showMessage(NETWORK_ERROR);
    }
  };

  const handleTreasureCollect = async () => {
    try {
      const { ok, data } = await requestJson("/api/treasures/collect", "POST", { island });
      if (ok && data.ok) {
        absorb(data);
        if (data.message) showMessage(data.message);
        playSound("coin");
      } else if (data.error) {
        showMessage(data.error);
      }
    } catch {
      showMessage(NETWORK_ERROR);
    }
  };

  const handlePlaydate = (friendId: string, activity: Activity) => {
    const friend = residents.find((r) => r.id === friendId);
    if (!friend || !alive) return;
    showMessage(`${alive.name} y ${friend.name} ${ACTIVITY_TEXT[activity]}`);
    const now = Date.now();
    if (now - lastPlaydate.current < PLAYDATE_MS) return;
    lastPlaydate.current = now;
    void requestJson("/api/pet/action", "POST", { action: "friend", friendId })
      .then(({ ok, data }) => ok && data.ok && absorb(data))
      .catch(() => { });
  };

  useEffect(() => {
    if (!again) return;
    const id = window.setTimeout(() => setAgain(null), AGAIN_MS);
    return () => window.clearTimeout(id);
  }, [again, pulse]);
  const practice = (trick: TrickId) => {
    setActiveModal("none");
    void performAction("trick", { trick });
  };

  const onboardingEligible = bestiarySummary.unlockedCount <= 1 && !latestMemorial && progress.residents.length === 0;
  const onboardingStep = getOnboardingStep(alive, onboarding, onboardingEligible);

  const handleGraduated = () => {
    holdRef.current = false;
    setGraduating(false);
    if (afterParty.current) setProgress(afterParty.current);
    setLatestMemorial(null);
    setPet(null);
  };

  const trips = residents.filter((r) => isBack(r, clock));
  const news = {
    diary: progress.diary ? "Sin leer" : undefined,
    friends: progress.mail ? `${progress.mail} ${progress.mail === 1 ? "mensaje" : "mensajes"}` : undefined,
    sanctuary: trips.length ? (trips.length === 1 ? `Ha vuelto ${trips[0].name}` : `Han vuelto ${trips.length}`) : undefined,
  };
  const info = {
    evolution: alive?.stage === "adult" ? "Su camino" : "¿Qué será?",
    diary: "Sus noches",
    album: `${progress.treasures.foundCount}/${progress.treasures.totalCount} tesoros`,
    friends: "Visita su isla",
    sanctuary: residents.length ? `${residents.length} ${residents.length === 1 ? "graduada" : "graduadas"}` : "Aún vacío",
    bestiary: `${bestiarySummary.unlockedCount} de ${bestiarySummary.totalCount}`,
    memorial: "Las que no están",
  };
  const badges = {
    more: Number(Boolean(progress.diary)) + progress.mail + trips.length,
    missions:
      progress.missions.filter((m) => m.progress >= m.goal && !m.claimed).length +
      progress.achievements.filter((m) => m.progress >= m.goal && !m.claimed).length +
      Number(progress.bonus.ready && !progress.bonus.claimed) +
      Number(Boolean(progress.event && !progress.event.claimed)),
  };
  const canGraduate = Boolean(
    canCare && alive && alive.graduation.length > 0 && alive.graduation.every((r) => r.done)
  );
  const lastGraduate = residents[0];
  const islandName = (id: IslandId) => ISLANDS.find((i) => i.id === id)?.name ?? "";
  const close = () => setActiveModal("none");

  // Al volver tras unas horas, lo primero es saber qué ha pasado.
  const awayReady = Boolean(away && away.petId === alive?.id && canCare && !departed);
  useEffect(() => {
    if (!awayReady || activeModal !== "none" || onboardingStep || photo || evolving || graduating) return;
    const id = window.setTimeout(() => {
      // Desde el resumen se llega al diario: no hace falta abrirlo después.
      shownPage.current = progress.diary?.day ?? shownPage.current;
      setActiveModal("away");
    }, 900);
    return () => window.clearTimeout(id);
  }, [activeModal, awayReady, evolving, graduating, onboardingStep, photo, progress.diary]);
  const closeAway = () => {
    readAway.current = away?.since ?? null;
    setAway(null);
    setActiveModal("none");
    sendSeen(true);
  };

  // La página que escribió anoche se lee al abrir el juego, una vez.
  const newPage = progress.diary && progress.diary.petId === alive?.id ? progress.diary.day : null;
  useEffect(() => {
    if (!newPage || shownPage.current === newPage || awayReady || activeModal !== "none" || onboardingStep || photo || evolving || graduating) return;
    // Un momento para verla en su isla antes de abrir el cuaderno.
    const id = window.setTimeout(() => {
      shownPage.current = newPage;
      setActiveModal("diary");
    }, 1600);
    return () => window.clearTimeout(id);
  }, [activeModal, awayReady, evolving, graduating, newPage, onboardingStep, photo]);

  useEffect(() => rememberSoundOn(user.soundEnabled), [user.soundEnabled]);
  const silent = Boolean(departed || evolving || graduating);
  useGameAudio({
    enabled: user.soundEnabled,
    track: silent
      ? null
      : activeModal === "memorial"
        ? "recuerdo"
        : activeModal === "minigame"
          ? "juego"
          : dark && world.asleep
            ? "nana"
            : !alive && hasFarewell
              ? "recuerdo"
              : island,
    island,
    weather: getWeather(progressDay, island),
    night: hour >= 20 || hour < 6,
    asleep: dark && world.asleep,
    poops: world.poops,
    covered: activeModal !== "none" && activeModal !== "memorial" && activeModal !== "sanctuary",
    prizes: badges.missions,
    evoReady,
    need: alive && !isPaused ? (need?.icon ?? null) : null,
  });

  const theme = SHELL_THEMES[user.shellTheme] ?? SHELL_THEMES.sakura;

  return (
    <main
      className="hud"
      data-evolving={graduating ? "graduate" : (evolving ?? undefined)}
      data-photo={photo ? "" : undefined}
      data-sheet={!alive || isEgg || isPaused ? "" : undefined}
      data-dying={departed ? (waiting ? "wait" : (deathPhase ?? "fall")) : undefined}
      data-dark={dark && world.asleep ? "" : undefined}
      style={
        {
          "--bezel": theme.bezelBg,
          "--accent": theme.shellGradient,
          "--on-accent": theme.labelColor,
          "--cta": theme.buttonBg,
          "--on-cta": theme.buttonText,
        } as CSSProperties
      }
    >
      <WorldView
        state={world}
        pulse={pulse}
        paused={activeModal !== "none"}
        bubbleRef={bubbleRef}
        batterySaver={batterySaver}
        canPlayBall={Boolean(canCare && !pet?.isSleeping && !evolving && !graduating)}
        label={
          alive
            ? isEgg
              ? `${alive.name}, un huevo en su nido`
              : `${alive.name}, ${getSpecies(alive.speciesId).name}, ${MOOD_LABELS[world.mood].toLowerCase()}`
            : departed
              ? `Despedida de ${departed.name}`
              : "Un huevo espera en su nido"
        }
        worldRef={worldRef}
        onPet={handlePetting}
        onBallCatch={handleBallCatch}
        onDecorInteract={(_itemId, text) => alive && showMessage(`${alive.name} ${text}`)}
        onPlaydate={handlePlaydate}
        onTemper={(temper) => {
          if (!alive) return;
          if (temper === 2) vibrate(40);
          showMessage(temper === 1 ? `¡${alive.name} quiere jugar contigo!` : temper === 2 ? `${alive.name} está enojado: ¡quiere jugar!` : `${alive.name} ya no está enojado.`);
        }}
        onChallenger={() => challengerHere && !photo && setActiveModal("duel")}
        onPuddle={() => canCare && !photo && !actionBusy && void performAction("splash_puddle")}
        onForage={(kind) => canCare && !photo && void handleForage(kind)}
        onTreasure={() => canCare && !photo && void handleTreasureCollect()}
        onNest={() => canCare && !photo && !actionBusy && void performAction("collect_egg")}
        onResident={(id) => {
          const friend = residents.find((r) => r.id === id);
          if (friend) showMessage(`${friend.name} se alegra de verte.`);
        }}
        onGraduated={handleGraduated}
        onDark={setDark}
        onEvolve={handleEvolve}
        onDeath={handleDeath}
        onBusy={setSceneBusy}
        onPoop={() => canCare && !evolving && !photo && !actionBusy && void performAction("clean")}
      />

      <Bubble
        bubbleRef={bubbleRef}
        text={statusMessage ?? need?.text ?? null}
        icon={statusMessage ? undefined : need?.icon}
        tags={tags}
      />

      <p role="status" className={evolving || graduating ? "evolve-caption" : "sr-only"}>
        {graduating && alive && `¡${alive.name} se ha graduado! Se muda al Santuario.`}
        {evolving === "start" && `¡Atención! ${alive?.name} está evolucionando…`}
        {evolving === "reveal" && alive && `¡${alive.name} ha evolucionado a ${getSpecies(alive.speciesId).name}!`}
      </p>

      {departed && waiting && (
        <div className="farewell-wait">
          <p role="status">{departed.name} apenas tiene fuerzas. Te esperaba para despedirse.</p>
          <button type="button" className="cta" onClick={() => setAttended(departed.id)}>
            Estar a su lado
          </button>
        </div>
      )}
      {departed && !waiting && (
        <>
          <div role="status" className="farewell-caption">
            <div key={deathPhase} className="farewell-line">
              {deathPhase === "fall" && <p>{departed.name} se queda sin fuerzas…</p>}
              {deathPhase === "soul" && <p>Adiós, {departed.name}.</p>}
              {deathPhase === "grave" && (
                <>
                  <p className="font-display text-2xl">{departed.name}</p>
                  <p className="text-sm">
                    Vivió {departed.daysLived === 1 ? "1 día" : `${departed.daysLived} días`} contigo · {departed.deathCause}
                  </p>
                </>
              )}
            </div>
          </div>
          <button type="button" onClick={finishFarewell} className="farewell-skip">
            Saltar
          </button>
        </>
      )}

      <div className="hud-top">
        {alive && <PetCard pet={alive} coins={progress.coins} onOpen={() => openModal("pet")} />}
        <Rail
          hidden={alive ? (isPaused ? ["pause", "travel", "photo", "tricks"] : isEgg ? ["photo", "tricks"] : []) : ["pause", "travel", "photo", "tricks"]}
          badges={badges}
          onOpen={handleRail}
        />
      </div>

      {alive && !isPaused && !photo && activeModal === "none" && (weatherBonus.badgeLabel || challengerHere || (canCare && !alive.isSleeping && progress.wish?.active)) && (
        <div className="hud-weather-row">
          {canCare && !alive.isSleeping && progress.wish?.active && (
            <span
              className="weather-bonus-pill"
              title={`Deseo ${Math.min(progress.wish.maxPerDay, progress.wish.completedToday + 1)}/${progress.wish.maxPerDay}${progress.wish.streak > 0 ? ` · Racha: ${progress.wish.streak}d` : ""}`}
            >
              💭 {progress.wish.active.label}
              {progress.wish.streak > 0 ? ` · 🔥 ${progress.wish.streak}` : ""}
            </span>
          )}
          {weatherBonus.badgeLabel && (
            <span className="weather-bonus-pill" title={weatherBonus.badgeHint ?? undefined}>
              <Sparkles className="w-3.5 h-3.5" aria-hidden />
              {weatherBonus.badgeLabel}
            </span>
          )}
          {challengerHere && (
            <button
              type="button"
              className="challenger-cta"
              onClick={() => setActiveModal("duel")}
            >
              <Swords className="w-3.5 h-3.5" aria-hidden />
              ¡Duelo vs {progress.challenger.name}!
            </button>
          )}
        </div>
      )}

      {(offline || !pwa.isOnline) && (
        <p role="status" className="offline-banner">
          Sin conexión · Reintentando...
        </p>
      )}

      <div className="hud-bottom">
        {alive && error && <ErrorNotice error={error} />}
        {onboardingStep && activeModal === "none" && !photo && !evolving && !graduating && (
          <OnboardingGuide step={onboardingStep} onDismiss={() => updateOnboarding({ status: "dismissed" })} />
        )}
        {alive && (
          <PushPromptBanner
            petName={alive.name}
            visible={Boolean(canCare && !alive.isSleeping && !onboardingStep && activeModal === "none" && !photo && !evolving && !graduating)}
            onSubscribed={() => showMessage("¡Avisos activados!")}
          />
        )}
        {evoReady && (
          <button type="button" disabled={isBusy} onClick={() => void performAction("evolve")} className="cta cta-float">
            Evolucionar
          </button>
        )}
        {canCare && !evoReady && alive?.nestEgg && (
          <button type="button" disabled={actionBusy} onClick={() => void performAction("collect_egg")} className="cta cta-float">
            Recoger el huevo
          </button>
        )}
        {senses.voice && alive && (
          <button type="button" onClick={() => senses.toggle("voice")} className="hint-button listening">
            <Mic className="w-4 h-4" strokeWidth={2.6} aria-hidden />
            Te escucha · Apagar
          </button>
        )}
        {canCare && !evoReady && again && !pet?.isSleeping && (
          <button type="button" disabled={actionBusy} onClick={() => practice(again)} className="hint-button">
            Practicar otra vez: {TRICKS.find((t) => t.id === again)?.name}
          </button>
        )}
        {island === "casa" && !evoReady && !again && (
          <div className="flex gap-2">
            <button type="button" onClick={() => openModal("bag")} className="hint-button">
              Decorar
            </button>
            <button type="button" onClick={() => setIndoors(false)} className="hint-button">
              Salir a la isla
            </button>
          </div>
        )}
        {canGraduate && !evoReady && !alive?.nestEgg && (
          <button type="button" onClick={() => openModal("pet")} className="hint-button">
            {alive?.name} ya puede graduarse
          </button>
        )}
        {!alive && (departed || (unseen && mourned === null)) ? null : !alive ? (
          <NewEggSheet
            title={
              farewell
                ? `${farewell.name} nos dejó`
                : lastGraduate
                  ? `${lastGraduate.name} vive ahora en el Santuario`
                  : "Elige tu huevo"
            }
            text={farewell ? `${farewell.deathCause}. Puedes cuidar un huevo nuevo.` : lastGraduate ? `Pasea por la isla ${islandName(lastGraduate.island)}. Elige el huevo de tu próxima mascota.` : undefined}
            eggs={progress.eggs}
            eggId={storedEgg?.id ?? null}
            onEgg={setEggId}
            lineage={lineage}
            error={error}
            onLineage={setLineage}
            onCreate={handleCreateEgg}
          />
        ) : isPaused ? (
          <div className="sheet">
            <p className="text-sm font-bold text-center">El tiempo está detenido para {alive.name}.</p>
            <button
              type="button"
              onClick={() => setActiveModal("daycare_intro")}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-[#4f5fd0] bg-[#eaeeff] px-4 text-sm font-bold text-[#27307a] shadow-sm"
            >
              <Info size={20} aria-hidden="true" />
              ¿Qué es la Guardería?
            </button>
            <button type="button" disabled={isBusy} onClick={() => void performAction("toggle_pause")} className="cta">
              Recoger de la Guardería
            </button>
          </div>
        ) : isEgg ? (
          <EggDock
            pet={alive}
            isBusy={actionBusy}
            onWarm={() => void performAction("warm_egg")}
            onHatch={() => void performAction("hatch")}
          />
        ) : (
          <CareDock pet={alive} isBusy={actionBusy} onAct={handleCare} />
        )}
      </div>

      {isDev && (
        <DevToolsPanel
          currentSpeciesId={pet?.speciesId}
          onSimulate={(m, extra) => void handleDevSimulate(m, extra)}
        />
      )}

      {activeModal === "travel" && (
        <TravelModal
          current={island}
          day={progressDay}
          favorite={alive?.favoriteIsland ?? null}
          pet={alive}
          coins={progress.coins}
          residents={residents}
          challenger={progress.challenger}
          onTravel={travel}
          onClose={close}
        />
      )}

      {activeModal === "pet" && alive && !isEgg && (
        <PetModal
          pet={alive}
          onEvolution={() => openModal("evolution")}
          onGraduate={() => {
            close();
            void performAction("graduate");
          }}
          onClose={close}
        />
      )}

      {activeModal === "tricks" && alive && canCare && (
        <TricksModal pet={alive} book={tricks[alive.id] ?? {}} busy={actionBusy} senses={senses} onTrick={practice} onClose={close} />
      )}

      {activeModal === "missions" && <MissionsModal progress={progress} onSend={send} onClose={close} />}

      {activeModal === "bag" && (
        <BagModal
          progress={progress}
          pet={alive}
          island={island}
          onSend={send}
          onUse={(itemId) => {
            close();
            void performAction("use_item", { itemId });
          }}
          onClose={close}
        />
      )}

      {activeModal === "more" && <MoreModal news={news} info={info} petName={alive?.name ?? null} onOpen={openModal} onClose={close} />}
      {activeModal === "evolution" && alive && <EvolutionModal pet={alive} onClose={close} />}
      {activeModal === "friends" && <FriendsModal onSeen={() => setProgress((p) => ({ ...p, mail: 0 }))} onClose={close} />}
      {activeModal === "away" && away && alive && (
        <AwayModal
          pet={alive}
          away={away}
          diary={Boolean(newPage)}
          onCare={(id) => {
            closeAway();
            handleCare(id);
          }}
          onDiary={() => {
            closeAway();
            setActiveModal("diary");
          }}
          onClose={closeAway}
        />
      )}
      {activeModal === "diary" && <DiaryModal onRead={() => setProgress((p) => ({ ...p, diary: null }))} onClose={close} />}
      {activeModal === "sanctuary" && (
        <SanctuaryModal residents={residents} tricks={tricks} onSend={send} onTravel={canCare ? travel : undefined} onClose={close} />
      )}
      {activeModal === "album" && <AlbumModal treasures={progress.treasures} onClose={close} />}

      {photo && alive && !isEgg && (
        <PhotoMode
          worldRef={worldRef}
          petName={alive.name}
          asleep={alive.isSleeping}
          onPose={animate}
          onShoot={() => playSound("shutter")}
          onSend={send}
          onClose={() => setPhoto(false)}
        />
      )}

      {activeModal === "minigame" && pet && (
        <MiniGameModal
          pet={pet}
          island={outside}
          weather={currentWeather}
          onComplete={handleMinigameComplete}
          onClose={() => setActiveModal("none")}
        />
      )}

      {activeModal === "duel" && alive && !isEgg && (
        <ChallengerDuelModal
          pet={alive}
          island={outside}
          challenger={progress.challenger}
          knownTricks={knownTricks(tricks[alive.id])}
          onResolved={(data) => {
            absorb(data);
            animate("played");
            if (data.message) showMessage(data.message);
          }}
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

      {activeModal === "daycare_intro" && alive && (
        <DaycareIntroModal petName={alive.name} onClose={close} />
      )}

      {activeModal === "settings" && (
        <SettingsModal
          user={user}
          prizeMinutes={alive ? Math.max(0, EXTREME_PRIZE.minutes - alive.extremeMinutes) : null}
          batterySaver={batterySaver}
          onToggleBatterySaver={toggleBatterySaver}
          canInstall={pwa.canInstall}
          isStandalone={pwa.isStandalone}
          onInstallPwa={pwa.promptInstall}
          onUpdateUser={handleUpdateUser}
          onLogout={handleLogout}
          onClose={() => setActiveModal("none")}
        />
      )}
    </main>
  );
}
