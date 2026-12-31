import { describe, expect, it } from "vitest";
import type { IslandGameType } from "@/lib/game/types";
import { ISLAND_GAME_GOALS, ISLAND_GAMES } from "./goals";
import { createGame, FishingGame, FruitGame, HOLES, LANES, MushroomGame, type IslandGame } from "./logic";

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Alguien que juega con cuidado, pero reacciona cada cuarto de segundo. */
function bot(id: IslandGameType, game: IslandGame) {
  if (id === "fruta") {
    const next = game.things.filter((t) => t.good && t.y > 0.6).sort((a, b) => a.y - b.y)[0];
    if (next) game.input({ kind: "aim", x: next.x / FruitGame.reach });
  } else if (id === "pesca") {
    if ((game as FishingGame).state === "bite") game.input({ kind: "tap" });
  } else if (id === "setas") {
    const hole = HOLES.findIndex((_, i) => (game as MushroomGame).at(i)?.good);
    if (hole >= 0) game.input({ kind: "hole", index: hole });
  } else if (id === "trineo") {
    const star = game.things.filter((t) => t.good && t.z < 0).sort((a, b) => b.z - a.z)[0];
    if (star) {
      const gap = LANES.indexOf(star.x) - (game as unknown as { lane: number }).lane;
      if (gap) game.input({ kind: "step", dir: gap > 0 ? 1 : -1 });
    }
  } else {
    const next = game.things.filter((t) => t.x > 0.2 && t.x < 2.4).sort((a, b) => a.x - b.x)[0];
    if (next && (next.good ? next.y > game.pet.y + 0.9 : game.pet.y < 0.5)) game.input({ kind: "tap" });
  }
}

function play(id: IslandGameType, seed: number, active: boolean) {
  const game = createGame(id, seeded(seed));
  for (let i = 0; !game.done; i += 1) {
    game.update(1 / 60);
    if (active && i % 15 === 0) bot(id, game);
  }
  return game.score;
}

describe("juegos de isla", () => {
  it.each(ISLAND_GAMES.map((g) => g.id))("%s se gana jugando y no se gana sin tocar nada", (id) => {
    const goal = ISLAND_GAME_GOALS[id];
    const seeds = Array.from({ length: 20 }, (_, i) => 101 + i * 977);
    const wins = seeds.filter((s) => play(id, s, true) >= goal).length;
    const idle = seeds.filter((s) => play(id, s, false) >= goal).length;
    expect(wins).toBeGreaterThanOrEqual(18);
    expect(idle).toBe(0);
  });

  it("el marcador no pasa de lo que acepta el servidor ni baja de cero", () => {
    for (const { id } of ISLAND_GAMES)
      for (let s = 1; s < 20; s += 1) {
        const score = play(id, s * 313, true);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(50);
      }
  });

  it("tirar de la caña antes de tiempo no da puntos", () => {
    const game = createGame("pesca", seeded(5));
    for (let i = 0; !game.done; i += 1) {
      game.update(1 / 60);
      if ((game as FishingGame).state === "wait" && i % 20 === 0) game.input({ kind: "tap" });
    }
    expect(game.score).toBe(0);
  });
});
