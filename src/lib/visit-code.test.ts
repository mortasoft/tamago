import { describe, expect, it } from "vitest";
import { createVisitCode, normalizeVisitCode, verifyVisitCode, visitCodePrefix } from "./visit-code";

describe("códigos de visita de islas", () => {
  const userA = "12ab34cd-56ef-4000-8000-000000000001";
  const userB = "98fe76dc-54ba-4000-8000-000000000002";

  it("genera códigos deterministas y los verifica", () => {
    const code = createVisitCode(userA);
    expect(code).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
    expect(code).toBe(createVisitCode(userA));
    expect(verifyVisitCode(userA, code)).toBe(true);
    expect(verifyVisitCode(userB, code)).toBe(false);
    expect(visitCodePrefix(code)).toBe("12ab34cd");
  });

  it("normaliza códigos escritos a mano o pegados como URL", () => {
    const code = createVisitCode(userA);
    const compact = code.replace(/-/g, "").toLowerCase();
    expect(normalizeVisitCode(compact)).toBe(code);
    expect(normalizeVisitCode(`https://tamago.mortasoft.com/visitar/${code}`)).toBe(code);
    expect(normalizeVisitCode("no-es-un-codigo")).toBeNull();
    expect(normalizeVisitCode("")).toBeNull();
  });
});
