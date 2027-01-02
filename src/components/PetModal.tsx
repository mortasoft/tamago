"use client";

import { Check, Circle, Network } from "lucide-react";
import { useState } from "react";
import { ITEMS_BY_ID } from "@/lib/game/items";
import { NEST } from "@/lib/game/lifecycle";
import { PALETTES, TRAITS } from "@/lib/game/personality";
import { getSpecies, STAGE_LABELS } from "@/lib/game/species";
import type { PetDTO, Requirement } from "@/lib/game/types";
import { ISLANDS } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { CreatureSprite, ItemSprite } from "./PixelSprite";

function Checklist({ list }: { list: Requirement[] }) {
  return (
    <ul className="row-list">
      {list.map((r) => (
        <li key={r.id} className="flex items-center gap-3 py-2">
          {r.done ? (
            <Check className="w-5 h-5 shrink-0 text-[#147a43]" strokeWidth={3} aria-label="Cumplido" />
          ) : (
            <Circle className="w-5 h-5 shrink-0 text-[#5a6280]" strokeWidth={2.4} aria-label="Pendiente" />
          )}
          <span className="flex-1 text-sm font-bold">{r.label}</span>
          {r.goal > 1 && (
            <span className="text-sm font-extrabold tabular-nums">
              {r.value} de {r.goal}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function PetModal({ pet, onEvolution, onGraduate, onClose }: { pet: PetDTO; onEvolution: () => void; onGraduate: () => void; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const trait = pet.trait ? TRAITS[pet.trait] : null;
  const island = ISLANDS.find((i) => i.id === pet.favoriteIsland)?.name;
  const ready = pet.graduation.length > 0 && pet.graduation.every((r) => r.done);
  const tastes = [
    { label: "Comida favorita", value: pet.favoriteFood && ITEMS_BY_ID[pet.favoriteFood]?.name, item: pet.favoriteFood, tip: "Prueba comidas de la tienda." },
    { label: "No le gusta", value: pet.dislikedFood && ITEMS_BY_ID[pet.dislikedFood]?.name, item: pet.dislikedFood, tip: "Lo sabrás cuando rechace un plato." },
    { label: "Isla preferida", value: island, item: null, tip: "Viaja para descubrirla." },
  ];

  return (
    <GameDialog title={pet.name} subtitle={`${getSpecies(pet.speciesId).name} · ${STAGE_LABELS[pet.stage]}`} onClose={onClose}>
      <div className="flex items-center gap-4">
        <CreatureSprite speciesId={pet.speciesId} palette={pet.palette} hat={pet.hat} size={116} className="shrink-0" />
        <div className="min-w-0 flex-1 text-sm font-bold space-y-1">
          <p>
            Generación {pet.generation}
            {pet.parentName ? ` · cría de ${pet.parentName}` : ""}
          </p>
          {pet.palette !== "normal" && <p>Color raro: {PALETTES[pet.palette].name}</p>}
          <p className="pt-1">Vínculo {Math.floor(pet.bond)} de 100</p>
          <div role="meter" aria-label="Vínculo" aria-valuenow={Math.floor(pet.bond)} aria-valuemin={0} aria-valuemax={100} className="meter meter-big">
            <span style={{ width: `${pet.bond}%`, background: "#ec4481" }} />
          </div>
          <p className="font-semibold">Sube con mimos, juegos y misiones, un poco cada día.</p>
        </div>
      </div>

      <button type="button" onClick={onEvolution} className="quiet-button mt-4 shrink-0 flex items-center justify-center gap-2">
        <Network className="w-5 h-5" strokeWidth={2.2} aria-hidden /> Ver su línea evolutiva
      </button>

      <h3 className="section-title">Carácter</h3>
      <p className="text-sm font-semibold">
        {trait ? (
          <>
            <strong className="font-extrabold">{trait.name}.</strong> {trait.text}
          </>
        ) : (
          "Todavía la estás conociendo. Se descubre a fuerza de cuidarla y jugar."
        )}
      </p>
      <dl className="row-list mt-2">
        {tastes.map((t) => (
          <div key={t.label} className="flex items-center gap-3 min-h-12 py-1.5">
            <dt className="flex-1 text-sm font-bold">{t.label}</dt>
            <dd className="flex items-center gap-2 text-sm text-right">
              {t.value ? <strong className="font-extrabold">{t.value}</strong> : <span className="font-semibold">{t.tip}</span>}
              {t.item && <ItemSprite id={t.item} size={36} className="shrink-0" />}
            </dd>
          </div>
        ))}
      </dl>

      {pet.stage !== "adult" ? (
        <>
          <h3 className="section-title">Cuando sea adulta</h3>
          <p className="text-sm font-semibold">
            Podrá poner huevos que hereden algo suyo y, cuando os conozcáis bien, graduarse y mudarse al Santuario.
          </p>
        </>
      ) : (
        <>
          <h3 className="section-title">Huevos ({pet.eggsLaid} de {NEST.max})</h3>
          {pet.nestEgg ? (
            <p className="text-sm font-semibold">Hay un huevo en el nido. Recógelo para guardarlo en la mochila.</p>
          ) : pet.nextEgg.length ? (
            <Checklist list={pet.nextEgg} />
          ) : (
            <p className="text-sm font-semibold">Ya ha puesto todos los huevos de su vida.</p>
          )}

          <h3 className="section-title">Graduación</h3>
          <Checklist list={pet.graduation} />
          {confirming ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm font-bold">
                {pet.name} se irá a vivir al Santuario y dejarás de cuidarla. Podrás verla pasear por{" "}
                {island ?? "su isla preferida"} y empezar con otro huevo. No se puede deshacer.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirming(false)} className="quiet-button flex-1">
                  Que se quede
                </button>
                <button type="button" onClick={onGraduate} className="cta flex-1">
                  Graduar
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm font-semibold">
                {ready
                  ? pet.nestEgg
                    ? "Está lista. Recoge antes el huevo del nido."
                    : "Está lista. No hay prisa: puede quedarse contigo todo lo que quieras."
                  : "Cuando se cumpla todo, tú decides si se gradúa y cuándo."}
              </p>
              <button type="button" disabled={!ready || pet.nestEgg} onClick={() => setConfirming(true)} className="cta mt-3 shrink-0">
                Celebrar la graduación
              </button>
            </>
          )}
        </>
      )}
    </GameDialog>
  );
}
