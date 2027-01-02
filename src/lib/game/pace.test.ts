import { describe, expect, it } from "vitest";
import { getNeeds } from "./mood";
import { petStateToDTO, rowToPetState } from "./mapper";
import type { Difficulty } from "./pace";
import { applyFeed, applyPetting, evaluatePushAlerts, simulatePet } from "./simulation";
import type { PetState, Stage } from "./types";

const DAY = { timezone: "UTC", sleepStartHour: 22, sleepEndHour: 7 };
const start = new Date("2026-05-01T08:00:00Z");
const after = (hours: number) => new Date(start.getTime() + hours * 3_600_000);
const pet = (over: Partial<PetState> = {}): PetState => ({
  ...rowToPetState({ id: "p", userId: "u", name: "Mochi", speciesId: "pipo", stage: "teen", status: "alive", bornAt: start, stageUpdatedAt: start, lastSimulatedAt: start, lastPoopAt: start, trait: "timida", bondDay: "" } as never),
  hunger: 100, happiness: 100, hygiene: 100, energy: 100, health: 100, poopCount: 0, isSick: false, lightsOff: false, isSleeping: false,
  careMistakes: 0, careScoreSum: 100, careScoreTicks: 1, stageActiveMinutes: 0, snackStreak: 0, bond: 0, bondToday: 0, level: 1, xp: 0, mealsFed: 0, snacksFed: 0, gamesPlayed: 0, gamesWon: 0, poopsCleaned: 0, eggsLaid: 0,
  ...over,
});
const live = (hours: number, over: Partial<PetState> = {}, difficulty: Difficulty = "normal") => simulatePet(pet(over), { ...DAY, difficulty }, after(hours));

describe("ritmo de los indicadores", () => {
  it("aguanta doce horas sola sin enfermar y un día entero sin morir", () => {
    expect(live(12).isSick).toBe(false);
    expect(live(28).status).toBe("alive");
    expect(live(60).status).toBe("dead");
  });

  it("las pequeñas piden más a menudo que las adultas", () => {
    const hunger = (stage: Stage) => live(6, { stage }).hunger;
    expect(hunger("baby")).toBeLessThan(hunger("teen"));
    expect(hunger("teen")).toBeLessThan(hunger("adult"));
  });

  it("la dificultad cambia el ritmo", () => {
    expect(live(6, {}, "extremo").hunger).toBeLessThan(live(6).hunger);
    expect(live(6).hunger).toBeLessThan(live(6, {}, "tranquilo").hunger);
  });

  it("muy triste rechaza la comida, pero siempre se la puede animar", () => {
    const sad = pet({ happiness: 0, hunger: 20 });
    expect(applyFeed(sad, "meal", start).ok).toBe(false);
    expect(getNeeds(petStateToDTO(sad, start))[0].id).toBe("sad");
    expect(applyPetting(sad, start).ok).toBe(true);
    const snack = applyFeed(sad, "snack", start);
    expect(snack.ok).toBe(true);
    expect(applyFeed(snack.pet, "meal", start).ok).toBe(true);
  });

  it("triste se recupera peor", () => {
    expect(live(1, { health: 50, happiness: 10 }).health).toBeLessThan(live(1, { health: 50 }).health);
  });

  it("agotada se duerme sola, salvo enferma o hambrienta", () => {
    expect(live(0.5, { energy: 5 }).isSleeping).toBe(true);
    expect(live(0.5, { energy: 5, isSick: true }).isSleeping).toBe(false);
    expect(live(0.5, { energy: 5, hunger: 5 }).isSleeping).toBe(false);
  });

  it("avisa cuando su vida corre peligro", () => {
    expect(evaluatePushAlerts(pet({ health: 29, isSick: true }))).toContain("danger");
    expect(evaluatePushAlerts(pet({ health: 29, isSick: true }))).not.toContain("sick");
    expect(evaluatePushAlerts(pet({ health: 31, isSick: true }))).toContain("sick");
  });
});
