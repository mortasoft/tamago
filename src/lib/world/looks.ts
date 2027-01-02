import type { Look } from "./anatomy";
import { ADULTS } from "./fantasy/adults";
import { YOUNG } from "./fantasy/young";
import { BIRDS } from "./fauna/birds";
import { PUPS } from "./fauna/pups";
import { RABBITS } from "./fauna/rabbits";
import { RODENTS } from "./fauna/rodents";
import { DRAGONS } from "./mythic/dragons";
import { FAIRIES } from "./mythic/fairies";
import { FIGHTERS } from "./mythic/fighters";
import { GHOSTS } from "./mythic/ghosts";

/** Cómo es cada especie. Las medidas comunes de cada etapa están en `anatomy.ts`. */

export const LOOKS: Record<string, Look> = {
  ...YOUNG,

  ...ADULTS,

  ...BIRDS,

  ...RABBITS,

  ...RODENTS,

  ...PUPS,

  ...DRAGONS,

  ...FAIRIES,

  ...FIGHTERS,

  ...GHOSTS,
};

export const getLook = (speciesId: string): Look => LOOKS[speciesId] ?? LOOKS.pipo;
