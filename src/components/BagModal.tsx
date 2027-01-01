"use client";

import { useState } from "react";
import { getEvent } from "@/lib/game/calendar";
import { fits, slotsOf } from "@/lib/game/house";
import { forSale, ITEMS, ITEMS_BY_ID, type ItemDef, type ItemKind } from "@/lib/game/items";
import { PALETTES } from "@/lib/game/personality";
import { getSpecies } from "@/lib/game/species";
import type { PetDTO, ProgressDTO } from "@/lib/game/types";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { Coins, Notice, type Send } from "./game-ui";
import { CreatureSprite, ItemSprite } from "./PixelSprite";

const KIND_LABELS: Record<ItemKind, string> = {
  food: "Comidas",
  tool: "Útiles",
  hat: "Sombreros",
  decor: "Muebles de exterior",
  room: "Para la casa",
  egg: "Huevos",
  material: "Materiales",
};
const KINDS: ItemKind[] = ["food", "tool", "hat", "decor", "room", "egg"];

export function BagModal({
  progress,
  pet,
  island,
  initialTab = "bag",
  onSend,
  onUse,
  onClose,
}: {
  progress: ProgressDTO;
  pet: PetDTO | null;
  island: IslandId;
  initialTab?: "bag" | "shop";
  onSend: Send;
  onUse: (itemId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"bag" | "shop">(initialTab);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const awake = Boolean(pet && pet.status === "alive" && pet.stage !== "egg" && !pet.isSleeping);
  const wearable = Boolean(pet && pet.stage !== "egg");
  const owned = (kind: ItemKind) => ITEMS.filter((i) => i.kind === kind && (progress.inventory[i.id] ?? 0) > 0);
  const indoors = island === "casa";
  const place = ISLANDS.find((i) => i.id === island);
  const furniture = [...owned("decor"), ...owned("room")];
  const crafts = ITEMS.filter((i) => i.craft);
  const travels = progress.residents.length > 0 || owned("material").length > 0;
  const empty = progress.eggs.length === 0 && Object.keys(progress.inventory).length === 0;

  async function send(url: string, body: unknown) {
    if (busy) return;
    setBusy(true);
    setNotice(await onSend(url, body));
    setBusy(false);
  }

  const count = (item: ItemDef) => progress.inventory[item.id] ?? 0;
  const free = (item: ItemDef) => count(item) - progress.decor.filter((d) => d.itemId === item.id).length;

  const usable = (kind: "food" | "tool") => {
    const items = owned(kind);
    if (!items.length) return null;
    return (
      <section key={kind}>
        <h3 className="section-title">{KIND_LABELS[kind]}</h3>
        <ul className="item-grid">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" disabled={!awake || busy} onClick={() => onUse(item.id)} className="item-tile">
                <ItemSprite id={item.id} size={64} />
                <span>{item.name}</span>
                <span className="item-count">
                  <span aria-hidden>×{count(item)}</span>
                  <span className="sr-only">{count(item)} en la mochila. {kind === "food" ? "Dar de comer" : "Usar"}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <GameDialog title={tab === "bag" ? "Mochila" : "Tienda"} subtitle={<Coins amount={progress.coins} label="Tienes" />} maxWidth={620} onClose={onClose}>
      <div role="group" aria-label="Sección" className="tabs">
        {(["bag", "shop"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id);
              setNotice(null);
            }}
          >
            {id === "bag" ? "Mochila" : "Tienda"}
          </button>
        ))}
      </div>
      <Notice value={notice} />

      {tab === "bag" ? (
        <>
          {empty && (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm font-bold">La mochila está vacía. Compra algo con las monedas que ganas jugando.</p>
              <button type="button" className="quiet-button" onClick={() => setTab("shop")}>
                Ir a la tienda
              </button>
            </div>
          )}
          {pet && !awake && (owned("food").length > 0 || owned("tool").length > 0) && (
            <p className="pt-3 text-sm font-bold">
              {pet.stage === "egg" ? "Podrás usar comidas y útiles cuando nazca." : pet.isSleeping ? "Está dormida: despiértala para usar comidas y útiles." : "Ahora no puede usar comidas ni útiles."}
            </p>
          )}
          {usable("food")}
          {usable("tool")}

          {owned("hat").length > 0 && (
            <section>
              <h3 className="section-title">Sombreros</h3>
              <ul className="item-grid">
                {owned("hat").map((item) => {
                  const on = pet?.hat === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        disabled={!wearable || busy}
                        onClick={() => void send("/api/pet/action", { action: "equip", itemId: on ? null : item.id })}
                        className="item-tile"
                      >
                        <ItemSprite id={item.id} size={64} />
                        <span>{item.name}</span>
                        <span className="text-xs font-bold">{on ? "Quitar" : "Poner"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {(indoors || furniture.length > 0) && (
            <section>
              <h3 className="section-title">{indoors ? "Tu casa" : "Muebles"}</h3>
              {place || indoors ? (
                <>
                  <p className="text-sm font-semibold mb-2">
                    {indoors
                      ? owned("room").length
                        ? "Elige qué va en cada sitio. Los cambios se ven al cerrar."
                        : "Aún no tienes nada para la casa. En la tienda hay papeles, suelos, muebles y cuadros."
                      : `Hay tres sitios en ${place!.name}. Cada isla se decora por separado, y lo de la casa se coloca dentro de ella.`}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {slotsOf(island).map((label, slot) => {
                      const here = progress.decor.find((d) => d.island === island && d.slot === slot)?.itemId ?? "";
                      const options = furniture.filter((i) => fits(island, slot, i.id) && (i.id === here || free(i) > 0));
                      if (indoors && !here && !options.length) return null;
                      return (
                        <label key={label} className="slot-field">
                          <span className="text-sm font-extrabold">{label}</span>
                          <span className="slot-preview">{here && <ItemSprite id={here} size={72} />}</span>
                          <select
                            value={here}
                            disabled={busy}
                            onChange={(e) => void send("/api/progress", { op: "place", island, slot, itemId: e.target.value || null })}
                          >
                            <option value="">Vacío</option>
                            {options.map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-sm font-semibold">Recoge a tu mascota de la Guardería para decorar su isla.</p>
              )}
            </section>
          )}

          {travels && (
            <section>
              <h3 className="section-title">Recuerdos de viaje</h3>
              <p className="text-sm font-semibold mb-1">
                Los materiales los traen las graduadas de sus expediciones. Con ellos haces cosas para la casa que no están en la tienda.
              </p>
              {owned("material").length > 0 && (
                <ul className="item-grid my-2">
                  {owned("material").map((item) => (
                    <li key={item.id} className="item-tile">
                      <ItemSprite id={item.id} size={56} />
                      <span>{item.name}</span>
                      <span className="item-count">
                        <span aria-hidden>×{count(item)}</span>
                        <span className="sr-only">{count(item)} en la mochila</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="row-list">
                {crafts.map((item) => {
                  const parts = Object.entries(item.craft!).map(([id, need]) => ({ id, need, have: progress.inventory[id] ?? 0 }));
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-2">
                      <ItemSprite id={item.id} size={56} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold">
                          {item.name}
                          {count(item) > 0 && <span className="font-bold"> · tienes {count(item)}</span>}
                        </p>
                        <ul className="flex flex-wrap gap-x-3 text-sm font-semibold">
                          {parts.map((p) => (
                            <li key={p.id} className="inline-flex items-center gap-1">
                              <ItemSprite id={p.id} size={22} />
                              <span className="tabular-nums">
                                {Math.min(p.have, p.need)} de {p.need}
                                <span className="sr-only"> {ITEMS_BY_ID[p.id].name}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        disabled={busy || parts.some((p) => p.have < p.need)}
                        onClick={() => void send("/api/progress", { op: "craft", itemId: item.id })}
                        aria-label={`Hacer ${item.name}`}
                        className="claim-button"
                      >
                        Hacer
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {progress.eggs.length > 0 && (
            <section>
              <h3 className="section-title">Huevos</h3>
              <ul className="item-grid">
                {progress.eggs.map((egg) => (
                  <li key={egg.id} className="item-tile">
                    <CreatureSprite speciesId={egg.speciesId} palette={egg.palette} size={64} />
                    <span>{egg.parentName ? `De ${egg.parentName}` : egg.origin === "expedicion" ? "De expedición" : getSpecies(egg.speciesId).name}</span>
                    <span className="text-xs font-bold">{PALETTES[egg.palette].name}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm font-semibold">Esperan aquí hasta que no tengas mascota. Entonces eliges cuál incubar.</p>
            </section>
          )}
        </>
      ) : (
        KINDS.map((kind) => {
          const event = getEvent(progress.day)?.id;
          const items = ITEMS.filter((i) => i.kind === kind && forSale(i) && (!i.event || i.event === event));
          return (
            <section key={kind}>
              <h3 className="section-title">{KIND_LABELS[kind]}</h3>
              <ul className="row-list">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-2">
                    <ItemSprite id={item.id} size={56} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold">
                        {item.name}
                        {count(ITEMS_BY_ID[item.id]) > 0 && <span className="font-bold"> · tienes {count(item)}</span>}
                      </p>
                      <p className="text-sm font-semibold">{item.text}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy || progress.coins < item.price || (kind === "hat" && count(item) > 0)}
                      onClick={() => void send("/api/progress", { op: "buy", itemId: item.id })}
                      aria-label={`Comprar ${item.name} por ${item.price} monedas`}
                      className="claim-button"
                    >
                      <Coins amount={item.price} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </GameDialog>
  );
}
