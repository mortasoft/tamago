"use client";

import type { OnboardingStep } from "@/lib/game/onboarding";

interface OnboardingGuideProps {
  step: OnboardingStep;
  onDismiss: () => void;
}

export function OnboardingGuide({ step, onDismiss }: OnboardingGuideProps) {
  return (
    <aside className="onboarding-card" aria-label="Guía inicial">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xs font-extrabold">
          <span className="onboarding-pill">Paso {step.step}/3</span>
          <span>{step.title}</span>
        </p>
        <p className="mt-1 text-xs font-semibold leading-snug opacity-90">{step.detail}</p>
      </div>
      <button type="button" onClick={onDismiss} className="quiet-button shrink-0 text-xs">
        Omitir
      </button>
    </aside>
  );
}
