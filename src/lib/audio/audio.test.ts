import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "../game/species";
import { ISLANDS } from "../world/island-list";
import { bedLevels, fliesLevel, visitors } from "./ambience";
import { composeBar, getTrack, type TrackId, TRACKS } from "./music";
import { VOICES } from "./voices";

const ids = Object.keys(TRACKS) as TrackId[];

describe("música", () => {
  it.each(ids)("%s tiene ocho compases por parte y todos cuadran", (id) => {
    const track = TRACKS[id];
    for (const part of Object.values(track.parts)) {
      expect(part).toHaveLength(8);
      for (const [chord, melody] of part) {
        expect(chord).toBeGreaterThan(0);
        expect(melody.split(" ")).toHaveLength(track.steps);
      }
    }
    expect(track.comp.pattern.split(" ")).toHaveLength(track.steps);
    expect(track.bass.split(" ")).toHaveLength(track.steps);
    for (const hits of Object.values(track.drums ?? {})) expect(hits).toHaveLength(track.steps);
  });

  it.each(ids)("%s suena en un registro cómodo, de día y de noche", (id) => {
    for (const night of [false, true]) {
      const track = getTrack(id, night);
      for (let bar = 0; bar < 120; bar += 1) {
        const { length, notes } = composeBar(track, bar, () => 0.5);
        expect(length).toBeGreaterThan(1);
        for (const n of notes) {
          expect(Number.isInteger(n.midi)).toBe(true);
          expect(n.midi).toBeGreaterThanOrEqual(33);
          expect(n.midi).toBeLessThanOrEqual(96);
          expect(n.at).toBeGreaterThanOrEqual(0);
          expect(n.at).toBeLessThan(length);
          expect(n.d).toBeGreaterThan(0);
        }
      }
    }
  });

  it("deja respirar la melodía entre vueltas", () => {
    const track = getTrack("pradera", false);
    const intro = composeBar(track, 0, () => 0.5).notes.some((n) => n.inst === track.leads[0]);
    const verse = composeBar(track, 4, () => 0.5).notes.some((n) => n.inst === track.leads[0]);
    expect([intro, verse]).toEqual([false, true]);
  });
});

describe("voces y ambiente", () => {
  it("cada especie tiene su voz", () => {
    const missing = SPECIES_CATALOG.filter((s) => s.stage !== "egg" && !VOICES[s.id]).map((s) => s.id);
    expect(missing).toEqual([]);
  });

  it("cada isla suena distinta y la lluvia se oye", () => {
    const place = { weather: "sol", night: false, poops: 0 } as const;
    const beds = ISLANDS.map((i) => JSON.stringify(bedLevels({ ...place, island: i.id })));
    expect(new Set(beds).size).toBe(ISLANDS.length);
    expect(bedLevels({ ...place, island: "pradera", weather: "lluvia" }).lluvia).toBe(1);
    expect(visitors({ ...place, island: "pradera", poops: 2 })).toHaveLength(visitors({ ...place, island: "pradera" }).length + 1);
  });

  it("las moscas zumban desde la primera caca y aumentan con más", () => {
    const place = { island: "pradera", weather: "sol", night: false } as const;
    expect(fliesLevel({ poops: 0 })).toBe(0);
    expect(fliesLevel({ poops: 1 })).toBeGreaterThan(0);
    expect(fliesLevel({ poops: 3 })).toBeGreaterThan(fliesLevel({ poops: 1 }));
    expect(fliesLevel({ poops: 10 })).toBeLessThanOrEqual(1);

    const v0 = visitors({ ...place, poops: 0 });
    const v1 = visitors({ ...place, poops: 1 });
    const v3 = visitors({ ...place, poops: 3 });
    expect(v1).toHaveLength(v0.length + 1);
    expect(v3[v3.length - 1][0]).toBeLessThan(v1[v1.length - 1][0]);
  });
});
