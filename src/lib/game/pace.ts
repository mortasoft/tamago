import type { Stage } from "./types";

export type Difficulty = "tranquilo" | "normal" | "extremo";

export const DIFFICULTIES: Record<Difficulty, { name: string; text: string; /** Ritmo al que bajan las barras. */ pace: number; /** Salud que pierde enferma o sin comer. */ harm: number }> = {
  tranquilo: { name: "Tranquilo", text: "Todo baja más despacio. Con entrar una o dos veces al día va bien.", pace: 0.65, harm: 0.65 },
  normal: { name: "Normal", text: "Pide atención dos o tres veces al día.", pace: 1, harm: 1 },
  extremo: { name: "Extremo", text: "Todo baja mucho más rápido. Hay que entrar al menos tres veces al día.", pace: 1.6, harm: 1.3 },
};

/** Premio por aguantar en Extremo: empieza tras un día seguido y se pierde al cambiar de dificultad. */
export const EXTREME_PRIZE = { minutes: 1440, multiplier: 1.5 };
/** Lo que hay que criarla en Extremo para que su graduación cuente como tal. */
export const EXTREME_GRADUATE_MINUTES = 3 * 1440;

export const extremePrize = (difficulty: string, extremeMinutes: number) =>
  difficulty === "extremo" && extremeMinutes >= EXTREME_PRIZE.minutes ? EXTREME_PRIZE.multiplier : 1;

export const isDifficulty = (value: unknown): value is Difficulty => typeof value === "string" && Object.hasOwn(DIFFICULTIES, value);

/** Las pequeñas piden más a menudo; las adultas aguantan más. */
const STAGE_PACE: Record<Stage, number> = { egg: 1, baby: 1.25, child: 1.1, teen: 1, adult: 0.9 };

export const paceOf = (stage: Stage, difficulty: Difficulty) => STAGE_PACE[stage] * DIFFICULTIES[difficulty].pace;
