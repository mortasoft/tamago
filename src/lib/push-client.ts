/** Cliente compartido para suscripción Web Push y elegibilidad del aviso a usuarios nuevos. */

export const PUSH_PROMPT_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
export const PUSH_DISMISSED_KEY = "tamago-push-prompt-dismissed-at";

export type PushPromptMode = "prompt" | "ios_install" | "hidden";

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isIosBrowser(ua: string, maxTouchPoints = 0): boolean {
  return /iPhone|iPad|iPod/i.test(ua) || (ua.includes("Macintosh") && maxTouchPoints > 1);
}

export function isPushPromptEligible(opts: {
  supported: boolean;
  vapidEnabled: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  dismissedAt: number | null;
  now: number;
  isIosNonStandalone: boolean;
}): PushPromptMode {
  if (!opts.vapidEnabled || opts.subscribed) return "hidden";
  if (opts.dismissedAt !== null && opts.now - opts.dismissedAt < PUSH_PROMPT_COOLDOWN_MS) {
    return "hidden";
  }
  if (opts.isIosNonStandalone) return "ios_install";
  if (!opts.supported || opts.permission !== "default") return "hidden";
  return "prompt";
}

export function readPushPromptDismissedAt(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PUSH_DISMISSED_KEY);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function dismissPushPrompt(now = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PUSH_DISMISSED_KEY, String(now));
  } catch {
    // Sin almacenamiento disponible.
  }
}

export async function fetchVapidConfig(): Promise<{ enabled: boolean; publicKey: string | null }> {
  const res = await fetch("/api/push/vapid-public-key");
  const data = await res.json().catch(() => ({}));
  return {
    enabled: Boolean(data.enabled),
    publicKey: typeof data.publicKey === "string" ? data.publicKey : null,
  };
}

export async function subscribeToPush(
  publicKey: string
): Promise<{ ok: true } | { ok: false; reason: "denied" | "error"; message: string }> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      reason: "denied",
      message: "Tu navegador bloquea los avisos. Permítelos en los ajustes del sitio.",
    };
  }

  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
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
    return {
      ok: false,
      reason: "error",
      message: "No se pudieron activar los avisos. Inténtalo de nuevo.",
    };
  }
  return { ok: true };
}

export async function unsubscribeFromPush(): Promise<boolean> {
  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  if (!existing) return false;
  await fetch("/api/push/subscribe", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: existing.endpoint }),
  });
  await existing.unsubscribe();
  return true;
}
