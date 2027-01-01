import { DESTINATIONS, toPlace } from "./expeditions";
import { ITEMS_BY_ID } from "./items";
import type { TraitId } from "./personality";
import { hash01, pick } from "./random";
import type { Stage } from "./types";

/** El diario: cada noche la mascota cuenta lo que ha vivido, con la voz de su edad. */

export type Voice = Exclude<Stage, "egg">;

export type FactKind =
  | "hatch" | "evolve" | "learn" | "egg" | "heal" | "visit" | "visitor" | "gift" | "favorite" | "travel" | "friend"
  | "win" | "trick" | "special" | "refuse" | "lose" | "back" | "feed" | "clean" | "pet" | "photo" | "graduate";

/** Algo que pasó de verdad ese día. `detail` es un nombre, una isla, un objeto o un truco. */
export interface Fact {
  kind: FactKind;
  detail: string;
  count: number;
}

/** Lo más memorable primero. */
const WEIGHT: Record<FactKind, number> = {
  graduate: 100, hatch: 95, evolve: 90, learn: 80, egg: 78, visit: 74, visitor: 72, heal: 66, favorite: 60, back: 56, gift: 52,
  travel: 48, friend: 46, win: 42, special: 36, trick: 34, refuse: 32, lose: 28, photo: 24, feed: 14, clean: 12, pet: 11,
};

type Lines = Record<Voice, readonly string[]>;

// {d} es el detalle. Los bebés no saben nombres: solo sueltan lo que sienten.
const LINES: Record<FactKind, Lines> = {
  hatch: {
    baby: ["¡Crac! Luz. ¡Hola!", "Huevo no. ¡Yo sí!"],
    child: ["¡Hoy nací! Fuera del huevo hay muchísimo sitio."],
    teen: ["Hoy nací. Había bastante luz."],
    adult: ["Hoy rompí el cascarón. Así empieza todo."],
  },
  evolve: {
    baby: ["Yo… ¿más grande? ¡Oh!"],
    child: ["¡He crecido! Ahora soy {d} y llego más alto."],
    teen: ["He cambiado otra vez: ahora soy {d}. Me he mirado en el agua un buen rato."],
    adult: ["Ya soy {d}. Me reconozco en los ojos; lo demás es nuevo.", "Hoy me convertí en {d}. He tardado, pero creo que era esto."],
  },
  learn: {
    baby: ["¡Yo sé! ¡Yo sé!"],
    child: ["¡Hoy aprendí a {d}! Lo enseñé hasta que me cansé.", "¡Ya sé {d}! ¡Me salió a mí sola!"],
    teen: ["Ya domino lo de {d}. Tampoco era para tanto. (Sí lo era.)"],
    adult: ["Por fin sé {d} como es debido. Nos ha costado, y ha valido la pena."],
  },
  egg: {
    baby: ["¿Eh? ¡Huevo!"],
    child: ["¡Hay un huevo! ¡Un huevo!"],
    teen: ["He puesto un huevo. No quiero hablar de ello. Bueno, un poco sí."],
    adult: ["Hoy recogiste mi huevo. Ojalá a quien salga le toquen días como los míos."],
  },
  visit: {
    baby: ["Casa otra. ¡Amigo {d}!"],
    child: ["¡Fuimos a ver a {d}! Su isla huele distinto.", "Hoy jugué con {d} en su isla. ¡Quiero volver!"],
    teen: ["Fuimos de visita a casa de {d}. Me lo pasé bien, pero no se lo digas."],
    adult: ["Visitamos a {d}. Es bonito ver cómo vive cada cual."],
  },
  visitor: {
    baby: ["¿Quién? ¡{d}! ¡Hola, hola!"],
    child: ["¡Vino {d} a jugar a mi isla! Le enseñé todos mis sitios."],
    teen: ["Apareció {d} sin avisar. Menos mal que la isla estaba decente."],
    adult: ["Hoy recibimos a {d}. La isla parece más grande cuando hay visita."],
  },
  gift: {
    baby: ["¡Regalo! ¡Papel!"],
    child: ["¡Alguien nos dejó un regalo! Me quedé con el lazo."],
    teen: ["Nos dejaron un regalo. Alguien tiene buen gusto."],
    adult: ["Alguien pasó y dejó un regalo. Estos detalles se recuerdan."],
  },
  heal: {
    baby: ["Pupa. Jarabe puaj. Ya no pupa."],
    child: ["Me puse malita, pero me cuidaste. El jarabe sabe raro."],
    teen: ["Estuve fatal. Gracias por la medicina, aunque sepa a calcetín."],
    adult: ["Caí enferma y no me dejaste sola. Lo tendré presente."],
  },
  favorite: {
    baby: ["¡ÑAM! ¡Más! ¡MÁS!"],
    child: ["¡Comí {d}! ¡Es lo mejor del mundo entero!"],
    teen: ["Había {d}. Por hoy te lo perdono todo."],
    adult: ["Me diste {d}. Sabes perfectamente lo que haces."],
  },
  back: {
    baby: ["¡{d} aquí! ¡Abrazo!"],
    child: ["¡{d} volvió de viaje! Yo también quiero ir."],
    teen: ["{d} ha vuelto de su viaje y no para de contarlo."],
    adult: ["{d} volvió de su expedición con los bolsillos llenos y una historia nueva."],
  },
  travel: {
    baby: ["¡Uooo! Otro suelo."],
    child: ["¡Fuimos {d}! Corrí hasta quedarme sin aire."],
    teen: ["Viaje {d}. El trayecto, regular; las vistas, diez."],
    adult: ["Fuimos {d}. Me senté un rato a mirar, sin más."],
  },
  friend: {
    baby: ["{d} grande. ¡Jugar!"],
    child: ["Jugué con {d}. ¡Casi gano!"],
    teen: ["Pasé el rato con {d}. Me contó cosas de cuando vivía contigo."],
    adult: ["Estuve con {d}. Algún día seré yo quien cuente las historias."],
  },
  win: {
    baby: ["¡Gané! ¿Qué es ganar?"],
    child: ["¡Ganamos un juego! ¡Nadie nos gana!"],
    teen: ["Ganamos. Evidentemente."],
    adult: ["Ganamos una partida. Todavía estoy en forma."],
  },
  special: {
    baby: ["Cosa rica. ¡Ñam!"],
    child: ["Hoy probé {d}. ¡Me lo acabé todo!"],
    teen: ["Cayó {d}. Un detalle por tu parte."],
    adult: ["Cenamos {d}. Los días así saben mejor."],
  },
  trick: {
    baby: ["Lo intento. ¡Pum! Otra vez."],
    child: ["Practiqué lo de {d}. Me mareé un poquito."],
    teen: ["Ensayé lo de {d}. Si alguien pregunta, me salió a la primera."],
    adult: ["Repasamos lo de {d}. Lo importante es no perder la costumbre."],
  },
  refuse: {
    baby: ["Puaj. ¡NO!"],
    child: ["Me quisiste dar {d}. ¡Puaj, puaj y puaj!"],
    teen: ["¿{D}? ¿En serio? Creía que nos conocíamos."],
    adult: ["Rechacé {d} con toda la educación posible."],
  },
  lose: {
    baby: ["¡Bota! ¡Se fue!"],
    child: ["Perdí jugando. ¡Mañana gano yo!"],
    teen: ["Perdimos un juego. El sol me daba en los ojos."],
    adult: ["Perdimos una partida. También nos reímos."],
  },
  photo: {
    baby: ["¡Flash! ¡Ay!"],
    child: ["¡Me hiciste una foto! Saqué la lengua."],
    teen: ["Me hiciste una foto. Espero que fuera por mi lado bueno."],
    adult: ["Nos hicimos una foto. Me gustará verla dentro de un tiempo."],
  },
  feed: {
    baby: ["¡Ñam ñam! Tripa llena."],
    child: ["Comí mucho y no me dejé nada."],
    teen: ["Comida correcta. Repetiría."],
    adult: ["Comimos bien y sin prisa."],
  },
  clean: {
    baby: ["Agua. ¡Brrr! Pompas."],
    child: ["Me bañé. ¡Había una pompa más grande que yo!"],
    teen: ["Baño. Ahora huelo a flores, qué remedio."],
    adult: ["Un buen baño y la isla recogida. Con eso me basta."],
  },
  pet: {
    baby: ["Mimo. Calentito."],
    child: ["Me hiciste mimos y cerré los ojos."],
    teen: ["Hubo mimos. No me quejé."],
    adult: ["Me hiciste compañía un rato. Es lo que más me gusta del día."],
  },
  graduate: {
    baby: ["¡Adiós! ¡Hola!"],
    child: ["¡Me mudo al Santuario!"],
    teen: ["Me mudo al Santuario. Ven a verme, ¿vale?"],
    adult: ["Me he graduado. Me llevo este diario casi lleno y deja que te diga una cosa: gracias."],
  },
};

/** Días sin nada que contar. Nunca reprochan que no vinieras. */
const QUIET: Lines = {
  baby: ["Nube. Otra nube. Zzz."],
  child: ["Hoy conté nubes. Había una con forma de pez.", "Encontré una piedra redonda. Es mía."],
  teen: ["Día tranquilo. He perfeccionado el arte de no hacer nada.", "No pasó gran cosa. Se agradece."],
  adult: ["Un día en calma. Escuché el viento y ordené las ideas.", "Hoy no hubo novedades. También hacen falta días así."],
};

const CLOSING: Record<TraitId, Lines> = {
  glotona: { baby: ["¿Más ñam?"], child: ["¿Qué habrá mañana para desayunar?"], teen: ["Me voy a dormir con hambre de desayuno."], adult: ["Mañana, algo con salsa."] },
  dormilona: { baby: ["Zzz."], child: ["Se me cierran los oj"], teen: ["Y ahora, la mejor parte: la cama."], adult: ["Apago la luz. Dormir también es vivir."] },
  juguetona: { baby: ["¡Otra vez!"], child: ["¡Mañana más, más y más!"], teen: ["Mañana, revancha."], adult: ["Aún me quedan ganas de jugar."] },
  timida: { baby: ["Tú, cerca."], child: ["No le enseñes esto a nadie, ¿eh?"], teen: ["Si lees esto, haz como que no."], adult: ["Me cuesta decirlo en voz alta, así que lo escribo."] },
  curiosa: { baby: ["¿Y eso?"], child: ["¿Por qué la Luna nos sigue?"], teen: ["Tengo una lista de preguntas para mañana."], adult: ["Siempre queda algo por mirar."] },
  tranquila: { baby: ["Mmm."], child: ["Ha sido un día bonito."], teen: ["Todo bien. En serio."], adult: ["No le pido más al día."] },
};

const VERBS: Record<string, string> = { saludar: "saludar", girar: "girar", cantar: "cantar" };

/** Convierte lo que se guarda en algo que se pueda leer dentro de una frase. */
function readable(kind: FactKind, detail: string): string {
  if (kind === "travel") {
    const place = DESTINATIONS.find((d) => d.island === detail);
    return place ? toPlace(place.label) : "de viaje";
  }
  if (kind === "special" || kind === "favorite" || kind === "refuse") return ITEMS_BY_ID[detail]?.name.toLowerCase() ?? "algo nuevo";
  if (kind === "learn" || kind === "trick") return VERBS[detail] ?? "eso";
  return detail;
}

export const voiceOf = (stage: Stage): Voice => (stage === "egg" ? "baby" : stage);

const LENGTH: Record<Voice, number> = { baby: 2, child: 2, teen: 2, adult: 3 };

/** Escribe la página de un día. La misma jornada da siempre la misma página. */
export function writeEntry(who: { petId: string; stage: Stage; trait: TraitId }, day: string, facts: Fact[]): string {
  const voice = voiceOf(who.stage);
  const r = (name: string) => hash01(`${who.petId}:${day}:${name}`);
  const seen = new Set<FactKind>();
  const best = [...facts]
    .sort((a, b) => WEIGHT[b.kind] + r(b.kind + b.detail) * 8 - (WEIGHT[a.kind] + r(a.kind + a.detail) * 8))
    // Un recuerdo de cada clase, y el intento sobra si acabó aprendiéndolo.
    .filter((f) => {
      if (seen.has(f.kind) || (f.kind === "trick" && facts.some((o) => o.kind === "learn"))) return false;
      seen.add(f.kind);
      return true;
    })
    .slice(0, LENGTH[voice]);

  const lines = best.map((f) => {
    const d = readable(f.kind, f.detail);
    return pick(LINES[f.kind][voice], r(`frase:${f.kind}`))
      .replaceAll("{D}", () => d.charAt(0).toUpperCase() + d.slice(1))
      .replaceAll("{d}", () => d);
  });
  if (!lines.length) lines.push(pick(QUIET[voice], r("calma")));
  lines.push(pick(CLOSING[who.trait][voice], r("cierre")));
  return lines.join("\n");
}

/** Día anterior a "AAAA-MM-DD". */
export function previousDay(day: string): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}
