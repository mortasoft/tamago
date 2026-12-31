import { afterEach, describe, expect, it, vi } from "vitest";
import { getOnboardingStep, hasSeenDaycareIntro, INITIAL_ONBOARDING, markDaycareIntroSeen } from "./onboarding";

describe("onboarding guiado", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("muestra paso 1 para calentar y abrir el huevo", () => {
    const warm = getOnboardingStep({ status: "alive", stage: "egg", eggProgress: 40 }, INITIAL_ONBOARDING, true);
    expect(warm?.step).toBe(1);
    expect(warm?.title).toContain("calor");

    const ready = getOnboardingStep({ status: "alive", stage: "egg", eggProgress: 100 }, INITIAL_ONBOARDING, true);
    expect(ready?.step).toBe(1);
    expect(ready?.detail).toContain("Abrir el huevo");
  });

  it("avanza de paso 2 (comer) a paso 3 (jugar) y termina", () => {
    const s2 = getOnboardingStep({ status: "alive", stage: "baby", eggProgress: 100 }, { status: "active", fed: false, played: false }, true);
    expect(s2?.step).toBe(2);

    const s3 = getOnboardingStep({ status: "alive", stage: "baby", eggProgress: 100 }, { status: "active", fed: true, played: false }, true);
    expect(s3?.step).toBe(3);

    const done = getOnboardingStep({ status: "alive", stage: "baby", eggProgress: 100 }, { status: "active", fed: true, played: true }, true);
    expect(done).toBeNull();
  });

  it("no se muestra si se omite, ya se completó o el jugador no es nuevo", () => {
    const pet = { status: "alive" as const, stage: "baby" as const, eggProgress: 100 };
    expect(getOnboardingStep(pet, { status: "dismissed", fed: false, played: false }, true)).toBeNull();
    expect(getOnboardingStep(pet, { status: "done", fed: true, played: true }, true)).toBeNull();
    expect(getOnboardingStep(pet, INITIAL_ONBOARDING, false)).toBeNull();
  });

  it("recuerda si ya se mostró la explicación de la Guardería", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    expect(hasSeenDaycareIntro()).toBe(false);
    markDaycareIntroSeen();
    expect(hasSeenDaycareIntro()).toBe(true);
  });
});
