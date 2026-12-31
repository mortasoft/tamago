import { afterEach, describe, expect, it, vi } from "vitest";
import { readBatterySaver, saveBatterySaver } from "./graphics";

describe("preferencia de ahorro de batería", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("devuelve false sin window (SSR)", () => {
    expect(readBatterySaver()).toBe(false);
    expect(() => saveBatterySaver(true)).not.toThrow();
  });

  it("guarda y lee el estado desde localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    });
    expect(readBatterySaver()).toBe(false);
    saveBatterySaver(true);
    expect(readBatterySaver()).toBe(true);
    saveBatterySaver(false);
    expect(readBatterySaver()).toBe(false);
  });
});
