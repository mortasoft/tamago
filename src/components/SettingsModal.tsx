"use client";

import { Bell, BellOff, LogOut, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { SHELL_THEME_LIST } from "@/lib/themes";
import type { ShellTheme, UserPublic } from "@/lib/game/types";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

interface SettingsModalProps {
  user: UserPublic;
  onUpdateUser: (patch: Partial<UserPublic>) => Promise<void>;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

export function SettingsModal({
  user,
  onUpdateUser,
  onLogout,
  onClose,
}: SettingsModalProps) {
  const [sleepStart, setSleepStart] = useState(user.sleepStartHour);
  const [sleepEnd, setSleepEnd] = useState(user.sleepEndHour);
  const [timezone, setTimezone] = useState(user.timezone);
  const [pushSupported, setPushSupported] = useState(false);
  const [vapidEnabled, setVapidEnabled] = useState(false);
  const [vapidKey, setVapidKey] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [pushMsg, setPushMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supported =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window;
    setPushSupported(supported);

    fetch("/api/push/vapid-public-key")
      .then((res) => res.json())
      .then((data) => {
        setVapidEnabled(Boolean(data.enabled));
        setVapidKey(data.publicKey ?? null);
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
      await onUpdateUser({
        timezone,
        sleepStartHour: sleepStart,
        sleepEndHour: sleepEnd,
      });
      setPushMsg("Horario y zona horaria guardados.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePush() {
    if (!pushSupported || !vapidEnabled || !vapidKey) return;
    setPushMsg(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setSubscribed(false);
        setPushMsg("Notificaciones Web Push desactivadas.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushMsg("Permiso de notificaciones denegado en tu navegador.");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      const json = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });
      if (!res.ok) {
        setPushMsg("No se pudo guardar la suscripción en el servidor.");
        return;
      }
      setSubscribed(true);
      setPushMsg("¡Notificaciones Web Push activadas!");
    } catch {
      setPushMsg("Error activando notificaciones push.");
    }
  }

  async function testPush() {
    setPushMsg(null);
    const res = await fetch("/api/push/test", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setPushMsg(
      res.ok
        ? "Notificación de prueba enviada."
        : data.error ?? "No se pudo enviar la prueba."
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[min(92vw,540px)] max-h-[88dvh] overflow-y-auto rounded-3xl bg-white border-4 border-[#1f2438] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-pixel text-base text-[#1f2438]">AJUSTES</h2>
            <p className="text-xs font-bold text-slate-600 truncate max-w-[230px]">
              {user.name} · {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-extrabold px-3 py-1.5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800"
          >
            Cerrar
          </button>
        </div>

        {/* Selector de color de carcasa */}
        <section>
          <h3 className="text-xs font-extrabold uppercase text-slate-600 mb-2">
            Color de carcasa
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {SHELL_THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void onUpdateUser({ shellTheme: t.id as ShellTheme })}
                className={`rounded-xl px-2 py-2 border-2 flex items-center gap-2 text-xs font-extrabold transition ${
                  user.shellTheme === t.id
                    ? "border-[#1f2438] bg-slate-100"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: t.accentDot }}
                />
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Sonido */}
        <section className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-200 p-3">
          <div className="flex items-center gap-2">
            {user.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
            <span className="text-xs font-extrabold text-slate-800">
              Sonidos retro chiptune
            </span>
          </div>
          <button
            type="button"
            onClick={() => void onUpdateUser({ soundEnabled: !user.soundEnabled })}
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              user.soundEnabled
                ? "bg-emerald-500 text-white"
                : "bg-slate-300 text-slate-700"
            }`}
          >
            {user.soundEnabled ? "Activo" : "Silencio"}
          </button>
        </section>

        {/* Horario de sueño */}
        <section className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase text-slate-600">
            Horario de sueño nocturno
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[11px] font-bold text-slate-700 flex flex-col gap-1">
              Duerme desde (h)
              <input
                type="number"
                min={0}
                max={23}
                value={sleepStart}
                onChange={(e) => setSleepStart(Number(e.target.value))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-bold"
              />
            </label>
            <label className="text-[11px] font-bold text-slate-700 flex flex-col gap-1">
              Despierta a las (h)
              <input
                type="number"
                min={0}
                max={23}
                value={sleepEnd}
                onChange={(e) => setSleepEnd(Number(e.target.value))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-bold"
              />
            </label>
          </div>
          <label className="text-[11px] font-bold text-slate-700 flex flex-col gap-1">
            Zona horaria
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
            />
          </label>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveSchedule()}
            className="w-full rounded-xl bg-[#1f2438] text-white text-xs font-extrabold py-2 disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar horario"}
          </button>
        </section>

        {/* Web Push */}
        <section className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2">
          <div className="flex items-center gap-2">
            {subscribed ? (
              <Bell className="w-4 h-4 text-emerald-600" />
            ) : (
              <BellOff className="w-4 h-4 text-slate-500" />
            )}
            <h3 className="text-xs font-extrabold uppercase text-slate-600">
              Notificaciones Web Push
            </h3>
          </div>

          {!pushSupported ? (
            <p className="text-[11px] font-bold text-slate-500">
              Tu navegador no soporta notificaciones Web Push.
            </p>
          ) : !vapidEnabled ? (
            <p className="text-[11px] font-bold text-amber-700">
              Faltan claves VAPID en el servidor para habilitar Push en segundo plano.
            </p>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void togglePush()}
                className={`flex-1 rounded-xl py-2 text-xs font-extrabold ${
                  subscribed
                    ? "bg-rose-100 text-rose-700 border border-rose-300"
                    : "bg-emerald-600 text-white"
                }`}
              >
                {subscribed ? "Desactivar alertas" : "Activar alertas"}
              </button>
              {subscribed && (
                <button
                  type="button"
                  onClick={() => void testPush()}
                  className="px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-extrabold text-slate-800"
                >
                  Probar
                </button>
              )}
            </div>
          )}

          {pushMsg && (
            <p className="text-[11px] font-extrabold text-indigo-700">{pushMsg}</p>
          )}
        </section>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-rose-200 bg-rose-50 hover:bg-rose-100 py-2.5 text-xs font-extrabold text-rose-700"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
