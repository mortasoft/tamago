import type { IslandId } from "./island-list";

export interface MapNode {
  id: IslandId;
  /** Coordenadas porcentuales (0–100) dentro del mapa del archipiélago. */
  x: number;
  y: number;
}

export const ARCHIPELAGO_NODES: MapNode[] = [
  { id: "nieve", x: 23, y: 24 },
  { id: "luna", x: 78, y: 18 },
  { id: "pradera", x: 52, y: 47 },
  { id: "bosque", x: 22, y: 71 },
  { id: "playa", x: 77, y: 74 },
];

export const ARCHIPELAGO_ROUTES: Array<[IslandId, IslandId]> = [
  ["nieve", "pradera"],
  ["luna", "pradera"],
  ["bosque", "pradera"],
  ["playa", "pradera"],
  ["nieve", "luna"],
  ["bosque", "playa"],
];

export function getMapNode(id: IslandId): MapNode | undefined {
  return ARCHIPELAGO_NODES.find((n) => n.id === id);
}
