import { describe, expect, it } from "vitest";
import { ROOM } from "@/lib/world/room-items";
import { fits, HOUSE_SLOTS, slotsOf } from "./house";
import { ITEMS } from "./items";
import { TRAITS, type TraitId } from "./personality";
import { applyPlaydate, applyTrick } from "./simulation";
import { friendKey, knownTricks, practiceGain, readBooks, TRICK_BOND, TRICK_GOAL, trickKey, TRICKS } from "./tricks";
import type { PetState } from "./types";

const NOW = new Date("2026-05-04T12:00:00Z");
const pet = (patch: Partial<PetState> = {}) =>
  ({
    id: "p", name: "Luna", stage: "adult", status: "alive", trait: "juguetona", energy: 80, happiness: 50, hunger: 80, hygiene: 80, health: 90,
    level: 3, xp: 0, bond: 10, bondToday: 0, bondDay: "", isSleeping: false, isSick: false, discoveries: [], ...patch,
  }) as PetState;

describe("trucos", () => {
  it("cada carácter tiene uno fácil y otro difícil", () => {
    for (const trait of Object.keys(TRAITS) as TraitId[])
      expect(TRICKS.map((t) => practiceGain(trait, t.id, 0)).sort()).toEqual([1, 2, 4]);
    expect(practiceGain("juguetona", "girar", TRICK_BOND)).toBe(5);
  });

  it("practicando se aprende, y después ya no suma más", () => {
    let points = 0;
    let state = pet();
    let sessions = 0;
    for (;;) {
      const r = applyTrick({ ...state, energy: 80 }, "girar", points, NOW);
      expect(r.ok).toBe(true);
      points += r.gain;
      state = r.pet;
      sessions += 1;
      if (r.learned) break;
    }
    expect([points, sessions]).toEqual([TRICK_GOAL, 3]);
    const show = applyTrick(state, "girar", points, NOW);
    expect(show).toMatchObject({ ok: true, gain: 0, learned: false });
    expect(show.pet.happiness).toBeGreaterThan(state.happiness);
  });

  it("no practica dormida, enferma, agotada ni siendo huevo", () => {
    for (const patch of [{ isSleeping: true }, { isSick: true }, { energy: 5 }, { stage: "egg" }, { status: "paused" }] as Array<Partial<PetState>>)
      expect(applyTrick(pet(patch), "cantar", 0, NOW)).toMatchObject({ ok: false, gain: 0 });
    expect(applyPlaydate(pet({ isSleeping: true }), NOW).ok).toBe(false);
    expect(applyPlaydate(pet(), NOW).pet.happiness).toBe(55);
  });

  it("lee de los contadores los trucos y las amistades de cada mascota", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000";
    expect(Math.max(...TRICKS.map((t) => trickKey(id, t.id).length))).toBeLessThanOrEqual(60);
    const { tricks, friends } = readBooks({ feed: 3, [trickKey(id, "girar")]: 40, [trickKey(id, "cantar")]: 3, [friendKey(id)]: 7, "t:x:volar": 1 });
    expect(tricks).toEqual({ [id]: { girar: TRICK_GOAL, cantar: 3 } });
    expect(knownTricks(tricks[id])).toEqual(["girar"]);
    expect(friends).toEqual({ [id]: 7 });
  });
});

describe("casa", () => {
  const rooms = ITEMS.filter((i) => i.kind === "room");

  it("todo lo que se vende para la casa tiene modelo y algún sitio", () => {
    expect(rooms.map((i) => i.id).sort()).toEqual(Object.keys(ROOM).sort());
    for (const item of rooms) expect(HOUSE_SLOTS.some((_, slot) => fits("casa", slot, item.id))).toBe(true);
    for (const id of Object.keys(ROOM)) {
      const live = ROOM[id]();
      live.update(1, 1);
      expect(live.root.children.length).toBeGreaterThan(0);
    }
  });

  it("cada cosa solo cabe donde toca", () => {
    expect(fits("casa", 0, "papel_rayas")).toBe(true);
    expect(fits("casa", 3, "papel_rayas")).toBe(false);
    expect(fits("casa", 3, "farola")).toBe(false);
    expect(fits("pradera", 0, "sofa")).toBe(false);
    expect(fits("pradera", 0, "farola")).toBe(true);
    expect(fits("pradera", 3, "farola")).toBe(false);
    expect(fits("casa", 99, "sofa")).toBe(false);
    expect([slotsOf("casa").length, slotsOf("luna").length]).toEqual([10, 3]);
  });
});
