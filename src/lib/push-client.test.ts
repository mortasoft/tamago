import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dismissPushPrompt,
  isIosBrowser,
  isPushPromptEligible,
  PUSH_PROMPT_COOLDOWN_MS,
  readPushPromptDismissedAt,
} from "./push-client";

describe("push-client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const base = {
    supported: true,
    vapidEnabled: true,
    permission: "default" as NotificationPermission,
    subscribed: false,
    dismissedAt: null as number | null,
    now: 1_000_000_000,
    isIosNonStandalone: false,
  };

  it("muestra el aviso cuando el usuario es elegible", () => {
    expect(isPushPromptEligible(base)).toBe("prompt");
  });

  it("oculta el aviso si ya está suscrito, sin VAPID o permiso ya decidido", () => {
    expect(isPushPromptEligible({ ...base, subscribed: true })).toBe("hidden");
    expect(isPushPromptEligible({ ...base, vapidEnabled: false })).toBe("hidden");
    expect(isPushPromptEligible({ ...base, permission: "denied" })).toBe("hidden");
    expect(isPushPromptEligible({ ...base, permission: "granted" })).toBe("hidden");
    expect(isPushPromptEligible({ ...base, supported: false })).toBe("hidden");
  });

  it("respeta el enfriamiento de 7 días al descartarlo", () => {
    expect(isPushPromptEligible({ ...base, dismissedAt: base.now - 1000 })).toBe("hidden");
    expect(isPushPromptEligible({ ...base, dismissedAt: base.now - PUSH_PROMPT_COOLDOWN_MS - 1 })).toBe("prompt");
  });

  it("muestra la guía de instalación en iOS Safari sin standalone", () => {
    expect(isPushPromptEligible({ ...base, isIosNonStandalone: true, supported: false, permission: "unsupported" })).toBe("ios_install");
    expect(isIosBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe(true);
    expect(isIosBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 5)).toBe(true);
    expect(isIosBrowser("Mozilla/5.0 (Linux; Android 14)")).toBe(false);
    expect(isIosBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 0)).toBe(false);
  });

  it("guarda y lee la fecha de descarte en localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    expect(readPushPromptDismissedAt()).toBeNull();
    dismissPushPrompt(123456);
    expect(readPushPromptDismissedAt()).toBe(123456);
  });
});
