import { hash01 } from "./random";

/** Cosas que hace el jugador y que cuentan para misiones y logros. */
export type Deed =
  | "feed"
  | "special"
  | "clean"
  | "play"
  | "win"
  | "pet"
  | "travel"
  | "island_game"
  | "photo"
  | "hatch"
  | "adult"
  | "graduate"
  | "egg"
  | "rare"
  | "decor"
  | "favorite"
  | "trick"
  | "learn"
  | "friend"
  | "room"
  | "trip"
  | "craft"
  | "visit"
  | "missions"
  | "win_extreme"
  | "graduate_extreme"
  | "win_fruta"
  | "win_pesca"
  | "win_setas"
  | "win_trineo"
  | "win_luna";

export interface MissionDef {
  id: string;
  deed: Deed;
  goal: number;
  label: string;
  coins: number;
}

const MISSIONS: MissionDef[] = [
  { id: "feed3", deed: "feed", goal: 3, label: "Dale de comer 3 veces", coins: 15 },
  { id: "special1", deed: "special", goal: 1, label: "Dale una comida especial", coins: 20 },
  { id: "clean1", deed: "clean", goal: 1, label: "Déjala limpia", coins: 12 },
  { id: "play2", deed: "play", goal: 2, label: "Jugad a 2 minijuegos", coins: 18 },
  { id: "win1", deed: "win", goal: 1, label: "Ganad un minijuego", coins: 18 },
  { id: "pet5", deed: "pet", goal: 5, label: "Hazle mimos 5 veces", coins: 12 },
  { id: "travel1", deed: "travel", goal: 1, label: "Viajad a otra isla", coins: 12 },
  { id: "island1", deed: "island_game", goal: 1, label: "Jugad al juego de una isla", coins: 20 },
  { id: "photo1", deed: "photo", goal: 1, label: "Hazle una foto", coins: 12 },
  { id: "trick2", deed: "trick", goal: 2, label: "Practicad o haced 2 trucos", coins: 15 },
];

export const MISSION_BONUS = 25;
export const MISSION_BOND = 4;

/** Las tres misiones del día para un jugador. */
export function getDailyMissions(userId: string, day: string): MissionDef[] {
  return MISSIONS.map((m) => ({ m, r: hash01(`${userId}:${day}:${m.id}`) }))
    .sort((a, b) => a.r - b.r)
    .slice(0, 3)
    .map(({ m }) => m);
}

export interface AchievementDef {
  id: string;
  label: string;
  goal: number;
  coins: number;
  value: (counters: Record<string, number>, bestiary: number) => number;
}

const count = (deed: Deed) => (c: Record<string, number>) => c[deed] ?? 0;
const ISLAND_WINS: Deed[] = ["win_fruta", "win_pesca", "win_setas", "win_trineo", "win_luna"];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "hatch1", label: "Primer cascarón: haz nacer una mascota", goal: 1, coins: 20, value: count("hatch") },
  { id: "adult1", label: "Toda una vida: llega a adulta", goal: 1, coins: 60, value: count("adult") },
  { id: "graduate1", label: "Buen viaje: gradúa a una mascota", goal: 1, coins: 100, value: count("graduate") },
  { id: "graduate5", label: "Gran maestro: gradúa a 5", goal: 5, coins: 250, value: count("graduate") },
  { id: "egg1", label: "Nueva generación: recoge un huevo del nido", goal: 1, coins: 60, value: count("egg") },
  { id: "rare1", label: "Fuera de lo común: cría un color raro", goal: 1, coins: 80, value: count("rare") },
  { id: "favorite1", label: "La conoces bien: acierta su comida favorita", goal: 1, coins: 30, value: count("favorite") },
  { id: "feed100", label: "Buen provecho: 100 comidas", goal: 100, coins: 60, value: count("feed") },
  { id: "pet100", label: "Manos cariñosas: 100 mimos", goal: 100, coins: 60, value: count("pet") },
  { id: "win25", label: "Campeona: gana 25 minijuegos", goal: 25, coins: 80, value: count("win") },
  { id: "islands5", label: "Vuelta al mundo: gana el juego de cada isla", goal: 5, coins: 120, value: (c) => ISLAND_WINS.filter((d) => (c[d] ?? 0) > 0).length },
  { id: "decor5", label: "Hogar, dulce hogar: coloca 5 muebles", goal: 5, coins: 60, value: count("decor") },
  { id: "learn1", label: "Primera función: enséñale un truco", goal: 1, coins: 40, value: count("learn") },
  { id: "learn3", label: "Artista completa: enseña 3 trucos", goal: 3, coins: 90, value: count("learn") },
  { id: "friend10", label: "Pandilla: 10 ratos de juego con graduadas", goal: 10, coins: 70, value: count("friend") },
  { id: "room6", label: "Casa con encanto: coloca 6 cosas dentro", goal: 6, coins: 80, value: count("room") },
  { id: "trip10", label: "Agencia de viajes: recibe 10 expediciones", goal: 10, coins: 90, value: count("trip") },
  { id: "craft5", label: "Manitas: haz 5 recuerdos de viaje", goal: 5, coins: 120, value: count("craft") },
  { id: "visit5", label: "Buena vecindad: juega en 5 visitas", goal: 5, coins: 70, value: count("visit") },
  { id: "photo10", label: "Álbum lleno: haz 10 fotos", goal: 10, coins: 40, value: count("photo") },
  { id: "missions20", label: "Constancia: cobra 20 misiones", goal: 20, coins: 100, value: count("missions") },
  { id: "extreme10", label: "Sin miedo: gana 10 minijuegos con el premio de Extremo", goal: 10, coins: 100, value: count("win_extreme") },
  { id: "extreme1", label: "Leyenda: gradúa a una mascota tras 3 días seguidos en Extremo", goal: 1, coins: 300, value: count("graduate_extreme") },
  { id: "bestiary12", label: "Exploradora: descubre 12 especies", goal: 12, coins: 80, value: (_c, b) => b },
  { id: "bestiary24", label: "Naturalista: descubre 24 especies", goal: 24, coins: 160, value: (_c, b) => b },
  { id: "bestiary48", label: "Coleccionista: descubre 48 especies", goal: 48, coins: 500, value: (_c, b) => b },
  { id: "bestiary80", label: "Bestiario completo: 80 especies", goal: 80, coins: 800, value: (_c, b) => b },
];
