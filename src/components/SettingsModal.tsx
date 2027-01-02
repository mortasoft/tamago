"use client";

import { Bell, BellOff, Download, LogOut, Volume2, VolumeX, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { playSound, readVolumes, saveVolumes, type Bus } from "@/lib/audio";
import { fetchVapidConfig, subscribeToPush, unsubscribeFromPush } from "@/lib/push-client";
import { DIFFICULTIES, type Difficulty } from "@/lib/game/pace";
import { SHELL_THEME_LIST } from "@/lib/themes";
import type { ShellTheme, UserPublic } from "@/lib/game/types";
import { GameDialog } from "./GameDialog";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const formatHour = (h: number) => `${String(h).padStart(2, "0")}:00`;
const FIELD =
  "min-h-11 w-full rounded-lg border-2 border-[#1f2438]/30 bg-white px-2.5 text-base font-bold";

function Notice({ text }: { text: string | null }) {
  return (
    <p role="status" className="text-sm font-bold empty:hidden">
      {text}
    </p>
  );
}

const MIX: Array<{ bus: Bus; label: string }> = [
  { bus: "music", label: "Música" },
  { bus: "effects", label: "Voces y efectos" },
  { bus: "ambience", label: "Ambiente" },
];

interface SettingsModalProps {
  user: UserPublic;
  /** Minutos que faltan para el premio de Extremo; null sin mascota. */
  prizeMinutes: number | null;
  batterySaver: boolean;
  onToggleBatterySaver: (on: boolean) => void;
  canInstall: boolean;
  isStandalone: boolean;
  onInstallPwa: () => Promise<boolean>;
  onUpdateUser: (patch: Partial<UserPublic>) => Promise<boolean>;
  onLogout: () => Promise<boolean>;
  onClose: () => void;
}

export function SettingsModal({
  user,
  prizeMinutes,
  batterySaver,
  onToggleBatterySaver,
  canInstall,
  isStandalone,
  onInstallPwa,
  onUpdateUser,
  onLogout,
  onClose,
}: SettingsModalProps) {
  const [volumes, setVolumes] = useState(readVolumes);
  const [sleepStart, setSleepStart] = useState(user.sleepStartHour);
  const [sleepEnd, setSleepEnd] = useState(user.sleepEndHour);
  const [timezone, setTimezone] = useState(user.timezone);
  const [pushSupported, setPushSupported] = useState(false);
  const [vapidEnabled, setVapidEnabled] = useState(false);
  const [vapidKey, setVapidKey] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [prefMsg, setPrefMsg] = useState<string | null>(null);
  const [difficultyMsg, setDifficultyMsg] = useState<string | null>(null);
  const [scheduleMsg, setScheduleMsg] = useState<string | null>(null);
  const [logoutMsg, setLogoutMsg] = useState<string | null>(null);

  const timezones = useMemo(() => {
    const all = Intl.supportedValuesOf?.("timeZone") ?? [];
    return all.includes(user.timezone) ? all : [user.timezone, ...all];
  }, [user.timezone]);

  async function updatePreference(patch: Partial<UserPublic>) {
    const ok = await onUpdateUser(patch);
    setPrefMsg(ok ? null : "No se guardó el cambio. Revisa tu conexión e inténtalo de nuevo.");
  }

  useEffect(() => {
    const supported =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window;
    setPushSupported(supported);

    void fetchVapidConfig()
      .then((data) => {
        setVapidEnabled(data.enabled);
        setVapidKey(data.publicKey);
      })
      .catch(() => {});

    if (supported) {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setSubscribed(Boolean(sub)))
        .catch(() => {});
    }
  }, []);

  async function saveSchedule() {
    setSaving(true);
    try {
      const ok = await onUpdateUser({
        timezone,
        sleepStartHour: sleepStart,
        sleepEndHour: sleepEnd,
      });
      setScheduleMsg(
        ok
          ? "Horario guardado."
          : "No se guardó el horario. Revisa tu conexión e inténtalo de nuevo."
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePush() {
    if (!pushSupported || !vapidEnabled || !vapidKey) return;
    setPushMsg(null);
    try {
      if (subscribed) {
        await unsubscribeFromPush();
        setSubscribed(false);
        setPushMsg("Avisos desactivados.");
        return;
      }

      const result = await subscribeToPush(vapidKey);
      if (!result.ok) {
        setPushMsg(result.message);
        return;
      }
      setSubscribed(true);
      setPushMsg("Avisos activados.");
    } catch {
      setPushMsg("No se pudo cambiar el estado de los avisos. Inténtalo de nuevo.");
    }
  }

  async function testPush() {
    setPushMsg(null);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setPushMsg(res.ok ? "Aviso de prueba enviado." : data.error ?? "No se pudo enviar la prueba.");
    } catch {
      setPushMsg("Sin conexión. No se envió la prueba.");
    }
  }

  return (
    <GameDialog title="Ajustes" subtitle={`${user.name} · ${user.email}`} onClose={onClose}>
      <div className="divide-y-2 divide-[#1f2438]/10 [&>section]:py-4 [&>section:first-child]:pt-1">
        <section>
          <h3 className="text-sm font-extrabold mb-2">Color de los mandos</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SHELL_THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={user.shellTheme === t.id}
                onClick={() => void updatePreference({ shellTheme: t.id as ShellTheme })}
                className={`min-h-11 rounded-xl px-3 border-2 bg-white flex items-center gap-2 text-sm font-extrabold transition-colors ${
                  user.shellTheme === t.id
                    ? "border-[#1f2438]"
                    : "border-transparent hover:border-[#1f2438]/30"
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: t.accentDot }}
                />
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between gap-3">
            <span id="sound-label" className="flex items-center gap-2 text-sm font-extrabold">
              {user.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              Sonido y música
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={user.soundEnabled}
              aria-labelledby="sound-label"
              onClick={() => void updatePreference({ soundEnabled: !user.soundEnabled })}
              className="min-h-11 flex items-center"
            >
              <span
                className={`w-14 h-8 rounded-full p-1 flex transition-colors ${
                  user.soundEnabled ? "bg-emerald-700 justify-end" : "bg-[#5a6280] justify-start"
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white" />
              </span>
            </button>
          </div>
          <Notice text={prefMsg} />
          {user.soundEnabled && (
            <div className="mt-2 grid gap-1">
              {MIX.map(({ bus, label }) => (
                <label key={bus} className="min-h-11 grid grid-cols-[7.5rem_1fr] items-center gap-3 text-sm font-bold">
                  {label}
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(volumes[bus] * 100)}
                    aria-valuetext={`${Math.round(volumes[bus] * 100)} %`}
                    onChange={(e) => {
                      const next = { ...volumes, [bus]: Number(e.target.value) / 100 };
                      setVolumes(next);
                      saveVolumes(next);
                      if (bus === "effects") playSound("coin");
                    }}
                    className="w-full h-11 accent-[#1f2438]"
                  />
                </label>
              ))}
            </div>
          )}
        </section>

        <section>
          <h3 className="text-sm font-extrabold mb-2">Dificultad</h3>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(DIFFICULTIES) as Difficulty[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={user.difficulty === id}
                onClick={async () => {
                  if (user.difficulty === id) return;
                  const ok = await onUpdateUser({ difficulty: id });
                  setDifficultyMsg(ok ? null : "No se guardó la dificultad. Revisa tu conexión e inténtalo de nuevo.");
                }}
                className={`min-h-11 rounded-xl px-1 border-2 text-sm font-extrabold transition-colors ${
                  user.difficulty === id ? "border-[#1f2438] bg-[#ffd23f]" : "border-transparent bg-white hover:border-[#1f2438]/30"
                }`}
              >
                {DIFFICULTIES[id].name}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-2 text-sm font-semibold">{DIFFICULTIES[user.difficulty].text}</p>
          <p className="mt-1 text-sm font-semibold">
            {user.difficulty !== "extremo"
              ? "En Extremo, tras un día seguido, los minijuegos dan un 50 % más de monedas y XP."
              : prizeMinutes === null
                ? "Cuando tu mascota lleve un día seguido en Extremo, los minijuegos darán un 50 % más de monedas y XP."
                : prizeMinutes > 0
                  ? `En ${Math.ceil(prizeMinutes / 60)} h más en Extremo, los minijuegos darán un 50 % más de monedas y XP. Si cambias, vuelve a empezar.`
                  : "Premio activo: los minijuegos dan un 50 % más de monedas y XP. Si cambias, lo pierdes."}
          </p>
          <Notice text={difficultyMsg} />
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-extrabold">Horario de sueño</h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm font-bold flex flex-col gap-1">
              Se duerme
              <select
                value={sleepStart}
                onChange={(e) => setSleepStart(Number(e.target.value))}
                className={FIELD}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold flex flex-col gap-1">
              Se despierta
              <select
                value={sleepEnd}
                onChange={(e) => setSleepEnd(Number(e.target.value))}
                className={FIELD}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {formatHour(h)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {sleepStart === sleepEnd && (
            <p className="text-sm font-bold">Con la misma hora, no dormirá de noche.</p>
          )}
          <label className="text-sm font-bold flex flex-col gap-1">
            Zona horaria
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={FIELD}>
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveSchedule()}
            className="min-h-11 w-full rounded-xl bg-[#1f2438] hover:bg-[#343b59] text-white text-sm font-extrabold disabled:opacity-60 transition-colors"
          >
            {saving ? "Guardando..." : "Guardar horario"}
          </button>
          <Notice text={scheduleMsg} />
        </section>

        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold">
            {subscribed ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
            Avisos cuando te necesita
          </h3>
          {!pushSupported ? (
            <p className="text-sm font-semibold">Este navegador no permite recibir avisos.</p>
          ) : !vapidEnabled ? (
            <p className="text-sm font-semibold">Los avisos aún no están disponibles.</p>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void togglePush()}
                className={`min-h-11 flex-1 rounded-xl text-sm font-extrabold ${
                  subscribed
                    ? "bg-white border-2 border-[#1f2438]"
                    : "bg-emerald-700 hover:bg-emerald-800 text-white"
                }`}
              >
                {subscribed ? "Desactivar avisos" : "Activar avisos"}
              </button>
              {subscribed && (
                <button
                  type="button"
                  onClick={() => void testPush()}
                  className="min-h-11 px-4 rounded-xl bg-white border-2 border-[#1f2438]/30 text-sm font-extrabold"
                >
                  Probar
                </button>
              )}
            </div>
          )}
          <Notice text={pushMsg} />
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span id="battery-label" className="flex items-center gap-2 text-sm font-extrabold">
              <Zap className="w-5 h-5" />
              Modo ahorro de batería
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={batterySaver}
              aria-labelledby="battery-label"
              onClick={() => onToggleBatterySaver(!batterySaver)}
              className="min-h-11 flex items-center"
            >
              <span
                className={`w-14 h-8 rounded-full p-1 flex transition-colors ${
                  batterySaver ? "bg-emerald-700 justify-end" : "bg-[#5a6280] justify-start"
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white" />
              </span>
            </button>
          </div>
          <p className="text-xs font-semibold opacity-80">
            Desactiva sombras y limita los gráficos 3D a 30 FPS para cuidar la batería.
          </p>
        </section>

        {(canInstall || isStandalone) && (
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-extrabold">
              <Download className="w-5 h-5" />
              Aplicación (PWA)
            </h3>
            {isStandalone ? (
              <p className="text-sm font-semibold">Tamago ya está instalada en este dispositivo.</p>
            ) : (
              <button
                type="button"
                onClick={() => void onInstallPwa()}
                className="min-h-11 w-full rounded-xl bg-[#1f2438] hover:bg-[#343b59] text-white text-sm font-extrabold transition-colors"
              >
                Instalar Tamago
              </button>
            )}
          </section>
        )}

        <section className="space-y-2">
          <button
            type="button"
            onClick={async () => {
              const ok = await onLogout();
              if (!ok) setLogoutMsg("No se pudo cerrar la sesión. Inténtalo de nuevo.");
            }}
            className="min-h-11 w-full flex items-center justify-center gap-2 rounded-xl border-2 border-[#a30f34] bg-white hover:bg-rose-50 text-sm font-extrabold text-[#a30f34] transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Cerrar sesión
          </button>
          <Notice text={logoutMsg} />
        </section>
      </div>
    </GameDialog>
  );
}
