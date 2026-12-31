import { describe, expect, it } from "vitest";
import { applyMood, getMood, getNeeds, type Mood } from "./mood";
import { SPECIES_CATALOG } from "./species";
import { getCreatureSprite, ICON_SPRITES } from "./sprites";

const healthy = {
  stage: "baby" as const,
  status: "alive" as const,
  isSick: false,
  isSleeping: false,
  hunger: 90,
  happiness: 90,
  hygiene: 90,
  energy: 90,
  health: 90,
  poopCount: 0,
};

describe("needs and mood", () => {
  it("asks for nothing when healthy, an egg or paused", () => {
    expect(getNeeds(healthy)).toEqual([]);
    expect(getNeeds({ ...healthy, stage: "egg", hunger: 0 })).toEqual([]);
    expect(getNeeds({ ...healthy, status: "paused", hunger: 0 })).toEqual([]);
    expect(getMood(healthy)).toBe("neutral");
  });

  it("puts sickness first and uses drawable icons", () => {
    const needs = getNeeds({
      ...healthy, isSick: true, hunger: 5, poopCount: 2, energy: 5, happiness: 5,
    });
    expect(needs.map((n) => n.id)).toEqual(["sick", "hungry", "dirty", "tired", "sad"]);
    for (const n of needs) expect(ICON_SPRITES[n.icon]).toBeDefined();
  });

  it("does not ask for blocked actions while asleep", () => {
    const pet = { ...healthy, isSleeping: true, hunger: 5, happiness: 5, energy: 5 };
    expect(getNeeds(pet)).toEqual([]);
    expect(getMood(pet)).toBe("asleep");
  });

  it("reports happy when radiant and tired when energy is low", () => {
    expect(getMood({ ...healthy, happiness: 98, health: 100 })).toBe("happy");
    expect(getMood({ ...healthy, energy: 10 })).toBe("tired");
  });
});

describe("applyMood", () => {
  const moods: Mood[] = ["happy", "asleep", "sick", "hungry", "sad", "tired"];
  it("changes every species visibly without altering the silhouette", () => {
    for (const s of SPECIES_CATALOG) {
      const def = getCreatureSprite(s.id);
      for (const frame of def.frames) {
        for (const mood of moods) {
          const out = applyMood(frame, def.palette, mood);
          expect(out.matrix, `${s.id}/${mood}`).not.toEqual(frame);
          out.matrix.forEach((row, y) => {
            expect(row).toHaveLength(frame[y].length);
            for (let x = 0; x < row.length; x += 1) {
              expect(row[x] === ".").toBe(frame[y][x] === ".");
              expect(row[x] === "O").toBe(frame[y][x] === "O");
              if (row[x] !== ".") expect(out.palette[row[x]]).toMatch(/^#[0-9a-f]{6}$/i);
            }
          });
        }
      }
    }
  });
});
