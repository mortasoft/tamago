import { describe, expect, it } from "vitest";
import { TRAITS, type TraitId } from "@/lib/game/personality";
import { ASKS_AFTER, patsToForgive, pickHabit, SECONDS, SULKS_AFTER, temperAfter, type Habit, type HabitContext } from "./habits";

const base: HabitContext = { trait: null, temper: 0, weak: false, tired: false, night: false, last: "" };
const tally = (c: Partial<HabitContext>) => {
  const count: Partial<Record<Habit, number>> = {};
  for (let i = 0; i < 2000; i += 1) {
    const h = pickHabit(i / 2000, { ...base, ...c });
    count[h] = (count[h] ?? 0) + 1;
  }
  return count;
};

describe("gestos espontáneos", () => {
  it("a gusto hace de todo menos pedir o enfadarse", () => {
    const seen = tally({});
    expect(Object.keys(seen)).toHaveLength(15);
    for (const h of ["beg", "stomp", "sulk"] as Habit[]) expect(seen[h]).toBeUndefined();
    for (const h of Object.keys(seen) as Habit[]) expect(SECONDS[h][0]).toBeGreaterThan(0);
  });

  it("solo vuela quien tiene alas, y no cuando está débil", () => {
    expect(tally({}).fly).toBeUndefined();
    expect(tally({ flier: true }).fly!).toBeGreaterThan(250);
    expect(tally({ flier: true, weak: true }).fly).toBeUndefined();
  });

  it("no repite el anterior y cada carácter tiene sus manías", () => {
    expect(tally({ last: "sit" }).sit).toBeUndefined();
    expect(tally({ trait: "dormilona" }).doze!).toBeGreaterThan(tally({ trait: "juguetona" }).doze! * 4);
    expect(tally({ trait: "juguetona" }).dance!).toBeGreaterThan(tally({ trait: "timida" }).dance! * 2);
    expect(tally({ night: true }).yawn!).toBeGreaterThan(tally({}).yawn! * 2);
  });

  it("débil no baila; aburrida pide; enfadada patalea o se pone de morros", () => {
    expect(tally({ weak: true }).dance).toBeUndefined();
    expect(tally({ weak: true, tired: true }).yawn!).toBeGreaterThan(400);
    expect(tally({ temper: 1 }).beg!).toBeGreaterThan(800);
    expect(Object.keys(tally({ temper: 2 })).sort()).toEqual(["idle", "stomp", "sulk"]);
  });

  it("la paciencia depende del carácter y siempre pide antes de enfadarse", () => {
    for (const t of Object.keys(TRAITS) as TraitId[]) {
      const steps = Array.from({ length: 400 }, (_, s) => temperAfter(s, t));
      expect(steps.indexOf(1)).toBeGreaterThan(20);
      expect(steps.indexOf(2)).toBeGreaterThan(steps.indexOf(1) + 30);
    }
    expect([temperAfter(0, null), temperAfter(ASKS_AFTER, null), temperAfter(SULKS_AFTER, null)]).toEqual([0, 1, 2]);
    expect(temperAfter(ASKS_AFTER, "tranquila")).toBe(0);
    expect([patsToForgive("timida"), patsToForgive(null)]).toEqual([1, 3]);
  });
});
