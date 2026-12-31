import { describe, expect, it } from "vitest";
import { BEATS, COLLAPSE, deathPhaseAt, FAREWELL, GRAVE, heartbeatAt, SOUL, STAR, THUD } from "./death-timing";

describe("guion de la despedida", () => {
  it("cuenta la historia en orden", () => {
    const marks = [0, ...BEATS, COLLAPSE, SOUL, STAR, GRAVE, THUD, FAREWELL];
    marks.slice(1).forEach((m, i) => expect(m).toBeGreaterThan(marks[i]));
    expect([0, COLLAPSE, SOUL, GRAVE, FAREWELL].map(deathPhaseAt)).toEqual(["fall", "still", "soul", "grave", "end"]);
  });

  it("los latidos se espacian, se debilitan y se paran", () => {
    const gaps = BEATS.slice(1).map((b, i) => b - BEATS[i]);
    gaps.slice(1).forEach((g, i) => expect(g).toBeGreaterThan(gaps[i]));
    expect(heartbeatAt(BEATS[3])).toBeLessThan(heartbeatAt(BEATS[0]));
    expect(heartbeatAt(COLLAPSE)).toBe(0);
  });
});
