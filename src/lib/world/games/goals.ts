import type { IslandGameType, MiniGameType } from "@/lib/game/types";
import type { IslandId } from "../island-list";

export type ClassicGameType = Exclude<MiniGameType, IslandGameType>;

/** Puntos necesarios para ganar el juego de cada isla. */
export const ISLAND_GAME_GOALS: Record<IslandGameType, number> = {
  fruta: 15,
  pesca: 5,
  setas: 12,
  trineo: 11,
  luna: 10,
};

/** Puntos necesarios para ganar los juegos clásicos. */
export const CLASSIC_GAME_GOALS: Record<ClassicGameType, number> = {
  direction: 3,
  catch: 13,
  rps: 2,
};

/** Metas de todos los juegos (islas + clásicos). */
export const GAME_GOALS: Record<MiniGameType, number> = {
  ...ISLAND_GAME_GOALS,
  ...CLASSIC_GAME_GOALS,
};

export interface GameInfo {
  id: MiniGameType;
  island?: IslandId;
  name: string;
  how: string;
  keys: string;
}

export interface IslandGameInfo extends GameInfo {
  id: IslandGameType;
  island: IslandId;
}

export const ISLAND_GAMES: IslandGameInfo[] = [
  { id: "fruta", island: "pradera", name: "Lluvia de fruta", how: "Arrastra para mover a tu mascota. Recoge la fruta y esquiva las piedras.", keys: "Flechas izquierda y derecha" },
  { id: "pesca", island: "playa", name: "Pesca tranquila", how: "Espera a que el corcho se hunda y toca enseguida. Si te adelantas, se escapa.", keys: "Barra espaciadora" },
  { id: "setas", island: "bosque", name: "Setas saltarinas", how: "Toca las setas rojas que asoman. Las moradas restan.", keys: "Teclas del 1 al 5" },
  { id: "trineo", island: "nieve", name: "Carrera en trineo", how: "Toca a un lado u otro para cambiar de carril. Coge estrellas y evita los pinos.", keys: "Flechas izquierda y derecha" },
  { id: "luna", island: "luna", name: "Saltos lunares", how: "Toca para saltar los cristales y alcanzar las estrellas. Hay un segundo salto en el aire.", keys: "Barra espaciadora" },
];

export const CLASSIC_GAMES: GameInfo[] = [
  { id: "direction", name: "Adivina la dirección", how: "Elige izquierda o derecha. Acierta 3 de 5 rondas hacia dónde mira tu mascota.", keys: "Flechas izquierda y derecha" },
  { id: "catch", name: "Atrapa estrellas", how: "Arrastra para mover a tu mascota. Junta 13 estrellas y esquiva las cacas en 20 s.", keys: "Flechas izquierda y derecha" },
  { id: "rps", name: "Piedra, Papel o Tijera", how: "Elige piedra, papel o tijera. Al mejor de 3 contra tu mascota.", keys: "Teclas 1, 2 y 3" },
];

export const ALL_GAMES: GameInfo[] = [...ISLAND_GAMES, ...CLASSIC_GAMES];

export function getGameInfo(id: MiniGameType): GameInfo {
  return ALL_GAMES.find((g) => g.id === id)!;
}
