/** Guía rápida de 3 pasos para el primer huevo. */

import type { PetDTO } from "./types";

const ONBOARDING_KEY = "tamago-onboarding-v1";
const DAYCARE_INTRO_KEY = "tamago-daycare-intro-v1";

export function hasSeenDaycareIntro(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DAYCARE_INTRO_KEY) === "1";
  } catch {
    return false;
  }
}

export function markDaycareIntroSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DAYCARE_INTRO_KEY, "1");
  } catch {
    // Sin almacenamiento disponible.
  }
}

export interface OnboardingState {
  status: "active" | "done" | "dismissed";
  fed: boolean;
  played: boolean;
}

export interface OnboardingStep {
  step: 1 | 2 | 3;
  title: string;
  detail: string;
}

export const INITIAL_ONBOARDING: OnboardingState = {
  status: "active",
  fed: false,
  played: false,
};

export function readOnboarding(): OnboardingState {
  if (typeof window === "undefined") return INITIAL_ONBOARDING;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_KEY);
    if (!raw) return INITIAL_ONBOARDING;
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    if (parsed.status !== "active" && parsed.status !== "done" && parsed.status !== "dismissed") {
      return INITIAL_ONBOARDING;
    }
    return {
      status: parsed.status,
      fed: Boolean(parsed.fed),
      played: Boolean(parsed.played),
    };
  } catch {
    return INITIAL_ONBOARDING;
  }
}

export function saveOnboarding(state: OnboardingState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento disponible.
  }
}

export function getOnboardingStep(
  pet: Pick<PetDTO, "status" | "stage" | "eggProgress"> | null,
  state: OnboardingState,
  eligible: boolean
): OnboardingStep | null {
  if (!eligible || !pet || pet.status !== "alive" || state.status !== "active") return null;
  if (pet.stage === "egg") {
    return pet.eggProgress < 100
      ? { step: 1, title: "Dale calor al huevo", detail: "Toca el huevo o pulsa «Dar calor» para ayudarlo a nacer." }
      : { step: 1, title: "¡Ya está listo!", detail: "Pulsa «Abrir el huevo» para conocer a tu mascota." };
  }
  if (!state.fed) {
    return { step: 2, title: "Aliméntala y mímalo", detail: "Dale su primera «Comida» abajo o acaríciala frotando sobre ella." };
  }
  if (!state.played) {
    return { step: 3, title: "Hora de jugar", detail: "Prueba un minijuego en «Jugar» o lánzale la pelota en la isla." };
  }
  return null;
}
