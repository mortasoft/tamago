import { describe, expect, it } from "vitest";
import { ARCHIPELAGO_NODES, ARCHIPELAGO_ROUTES, getMapNode } from "./archipelago";
import { ISLANDS } from "./island-list";

describe("mapa del Archipiélago", () => {
  it("ubica las 5 islas dentro del mapa sin solapamiento", () => {
    expect(ARCHIPELAGO_NODES).toHaveLength(ISLANDS.length);
    for (const island of ISLANDS) {
      const node = getMapNode(island.id);
      expect(node).toBeDefined();
      expect(node!.x).toBeGreaterThanOrEqual(10);
      expect(node!.x).toBeLessThanOrEqual(90);
      expect(node!.y).toBeGreaterThanOrEqual(10);
      expect(node!.y).toBeLessThanOrEqual(90);
    }
    for (let i = 0; i < ARCHIPELAGO_NODES.length; i += 1) {
      for (let j = i + 1; j < ARCHIPELAGO_NODES.length; j += 1) {
        const a = ARCHIPELAGO_NODES[i];
        const b = ARCHIPELAGO_NODES[j];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(25);
      }
    }
  });

  it("todas las rutas conectan islas existentes", () => {
    for (const [from, to] of ARCHIPELAGO_ROUTES) {
      expect(getMapNode(from)).toBeDefined();
      expect(getMapNode(to)).toBeDefined();
    }
  });
});
