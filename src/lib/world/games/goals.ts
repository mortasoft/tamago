import type { IslandGameType } from "@/lib/game/types";
import type { IslandId } from "../island-list";

/** Puntos necesarios para ganar el juego de cada isla. */
export const ISLAND_GAME_GOALS: Record<IslandGameType, number> = {
  fruta: 15,
  pesca: 5,
  setas: 12,
  trineo: 11,
  luna: 10,
};

export interface IslandGameInfo {
  id: IslandGameType;
  island: IslandId;
  name: string;
  how: string;
  keys: string;
}

export const ISLAND_GAMES: IslandGameInfo[] = [
  { id: "fruta", island: "pradera", name: "Lluvia de fruta", how: "Arrastra para mover a tu mascota. Recoge la fruta y esquiva las piedras.", keys: "Flechas izquierda y derecha" },
  { id: "pesca", island: "playa", name: "Pesca tranquila", how: "Espera a que el corcho se hunda y toca enseguida. Si te adelantas, se escapa.", keys: "Barra espaciadora" },
  { id: "setas", island: "bosque", name: "Setas saltarinas", how: "Toca las setas rojas que asoman. Las moradas restan.", keys: "Teclas del 1 al 5" },
  { id: "trineo", island: "nieve", name: "Carrera en trineo", how: "Toca a un lado u otro para cambiar de carril. Coge estrellas y evita los pinos.", keys: "Flechas izquierda y derecha" },
  { id: "luna", island: "luna", name: "Saltos lunares", how: "Toca para saltar los cristales y alcanzar las estrellas. Hay un segundo salto en el aire.", keys: "Barra espaciadora" },
];
