"use client";

import { useState, type ReactNode } from "react";
import { getEvent } from "@/lib/game/calendar";
import { fits, slotsOf } from "@/lib/game/house";
import { forSale, ITEMS, ITEMS_BY_ID, type ItemDef, type ItemKind } from "@/lib/game/items";
import { PALETTES } from "@/lib/game/personality";
import { getSpecies } from "@/lib/game/species";
import type { PetDTO, ProgressDTO } from "@/lib/game/types";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { Coins, Notice, Pager, Tabs, usePages, type Send } from "./game-ui";
import { CreatureSprite, ItemSprite } from "./PixelSprite";

type Category = ItemKind;
const CATEGORIES: Array<{ id: Category; label: string; icon: string }> = [
  { id: "food", label: "Comida", icon: "manzana" },
  { id: "tool", label: "Útiles", icon: "vitaminas" },
  { id: "hat", label: "Gorros", icon: "gorra" },
  { id: "decor", label: "Muebles", icon: "farola" },
  { id: "room", label: "Casa", icon: "sofa" },
  { id: "material", label: "Viajes", icon: "concha" },
  { id: "egg", label: "Huevos", icon: "huevo_brillante" },
];
/** Hasta nueve caben de una vez en un móvil; si hay más, de seis en seis para dejar sitio a las flechas. */
const tiles = (total: number) => (total > 9 ? 6 : 9);

function CategoryTabs({ shown, value, onChange }: { shown: Category[]; value: Category; onChange: (id: Category) => void }) {
  if (shown.length < 2) return null;
  return (
    <div role="group" aria-label="Categoría" className="category-tabs shrink-0">
      {CATEGORIES.filter((c) => shown.includes(c.id)).map((c) => (
        <button key={c.id} type="button" aria-pressed={value === c.id} onClick={() => onChange(c.id)}>
          <ItemSprite id={c.icon} size={36} />
          {c.label}
        </button>
      ))}
    </div>
  );
}

/** Lista por páginas. Con `key` distinta empieza de nuevo por la primera. */
function Paged<T>({ list, size, label, className, children }: { list: T[]; size: number; label: string; className: string; children: (item: T) => ReactNode }) {
  const pages = usePages(list, size);
  return (
    <>
      <ul className={className}>{pages.items.map(children)}</ul>
      <Pager {...pages} onPage={pages.setPage} label={label} className="mt-2" />
    </>
  );
}

function Shop({ category, progress, busy, count, onBuy }: { category: Category; progress: ProgressDTO; busy: boolean; count: (item: ItemDef) => number; onBuy: (id: string) => void }) {
  const event = getEvent(progress.day)?.id;
  const items = ITEMS.filter((i) => i.kind === category && forSale(i) && (!i.event || i.event === event));
  const { items: shown, page, pages, setPage } = usePages(items, tiles(items.length));
  const [pick, setPick] = useState<string | null>(null);
  // Siempre hay algo elegido de lo que se está viendo.
  const item = shown.find((i) => i.id === pick) ?? shown[0];
  const worn = item.kind === "hat" && count(item) > 0;
  return (
    <>
      <ul className="item-page mt-3">
        {shown.map((i) => (
          <li key={i.id}>
            <button type="button" aria-pressed={i.id === item.id} onClick={() => setPick(i.id)} className="item-tile">
              <ItemSprite id={i.id} size={52} />
              <span>{i.name}</span>
              <span className="text-xs">
                <Coins amount={i.price} />
              </span>
              {count(i) > 0 && (
                <span className="item-count">
                  <span aria-hidden>×{count(i)}</span>
                  <span className="sr-only">Tienes {count(i)}</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <Pager page={page} pages={pages} onPage={setPage} label="Páginas de la tienda" className="mt-2" />
      <div className="shop-pick">
        <div aria-live="polite" className="min-w-0 flex-1 text-sm">
          <p className="font-extrabold">{item.name}</p>
          <p className="font-semibold">{worn ? "Ya lo tienes." : progress.coins < item.price ? `${item.text} Te faltan ${item.price - progress.coins} monedas.` : item.text}</p>
        </div>
        <button type="button" disabled={busy || progress.coins < item.price || worn} onClick={() => onBuy(item.id)} aria-label={`Comprar ${item.name} por ${item.price} monedas`} className="claim-button">
          Comprar
        </button>
      </div>
    </>
  );
}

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
  const [bagCategory, setBagCategory] = useState<Category | null>(null);
  const [shopCategory, setShopCategory] = useState<Category>("food");
  const awake = Boolean(pet && pet.status === "alive" && pet.stage !== "egg" && !pet.isSleeping);
  const wearable = Boolean(pet && pet.stage !== "egg");
  const owned = (kind: ItemKind) => ITEMS.filter((i) => i.kind === kind && (progress.inventory[i.id] ?? 0) > 0);
  const indoors = island === "casa";
  const place = ISLANDS.find((i) => i.id === island);
  const furniture = [...owned("decor"), ...owned("room")];
  const crafts = ITEMS.filter((i) => i.craft);
  const travels = progress.residents.length > 0 || owned("material").length > 0;
  const empty = progress.eggs.length === 0 && Object.keys(progress.inventory).length === 0;
  // En la mochila solo salen las categorías con algo dentro; los muebles de fuera y de casa se colocan en el mismo sitio.
  const filled: Category[] = [
    ...(["food", "tool", "hat"] as const).filter((k) => owned(k).length > 0),
    ...(indoors || furniture.length > 0 ? (["decor"] as const) : []),
    ...(travels ? (["material"] as const) : []),
    ...(progress.eggs.length > 0 ? (["egg"] as const) : []),
  ];
  const category = bagCategory && filled.includes(bagCategory) ? bagCategory : filled[0];

  async function send(url: string, body: unknown) {
    if (busy) return;
    setBusy(true);
    setNotice(await onSend(url, body));
    setBusy(false);
  }

  const count = (item: ItemDef) => progress.inventory[item.id] ?? 0;
  const free = (item: ItemDef) => count(item) - progress.decor.filter((d) => d.itemId === item.id).length;

  const slots = slotsOf(island).flatMap((label, slot) => {
    const here = progress.decor.find((d) => d.island === island && d.slot === slot)?.itemId ?? "";
    const options = furniture.filter((i) => fits(island, slot, i.id) && (i.id === here || free(i) > 0));
    return indoors && !here && !options.length ? [] : [{ label, slot, here, options }];
  });

  return (
    <GameDialog title={tab === "bag" ? "Mochila" : "Tienda"} subtitle={<Coins amount={progress.coins} label="Tienes" />} maxWidth={620} onClose={onClose}>
      <Tabs
        label="Sección"
        value={tab}
        onChange={(id) => {
          setTab(id);
          setNotice(null);
        }}
        tabs={[
          { id: "bag", label: "Mochila" },
          { id: "shop", label: "Tienda" },
        ]}
      />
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
          <CategoryTabs shown={filled} value={category} onChange={setBagCategory} />
          {pet && !awake && (category === "food" || category === "tool") && (
            <p className="pt-3 text-sm font-bold">
              {pet.stage === "egg" ? "Podrás usar comidas y útiles cuando nazca." : pet.isSleeping ? "Está dormida: despiértala para usar comidas y útiles." : "Ahora no puede usar comidas ni útiles."}
            </p>
          )}
          {(category === "food" || category === "tool") && (
            <Paged key={category} list={owned(category)} size={tiles(owned(category).length)} label="Páginas de la mochila" className="item-page mt-3">
              {(item) => (
                <li key={item.id}>
                  <button type="button" disabled={!awake || busy} onClick={() => onUse(item.id)} className="item-tile">
                    <ItemSprite id={item.id} size={64} />
                    <span>{item.name}</span>
                    <span className="item-count">
                      <span aria-hidden>×{count(item)}</span>
                      <span className="sr-only">{count(item)} en la mochila. {category === "food" ? "Dar de comer" : "Usar"}</span>
                    </span>
                  </button>
                </li>
              )}
            </Paged>
          )}

          {category === "hat" && (
              <Paged list={owned("hat")} size={tiles(owned("hat").length)} label="Páginas de gorros" className="item-page mt-3">
                {(item) => {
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
                }}
              </Paged>
          )}

          {category === "decor" && (
            <section className="mt-3">
              {place || indoors ? (
                <>
                  <p className="text-sm font-semibold mb-2">
                    {indoors
                      ? owned("room").length
                        ? "Elige qué va en cada sitio. Los cambios se ven al cerrar."
                        : "Aún no tienes nada para la casa. En la tienda hay papeles, suelos, muebles y cuadros."
                      : `Hay tres sitios en ${place!.name}. Cada isla se decora por separado, y lo de la casa se coloca dentro de ella.`}
                  </p>
                  <Paged key={island} list={slots} size={4} label="Páginas de sitios" className="grid gap-2 sm:grid-cols-2">
                    {({ label, slot, here, options }) => (
                      <li key={label}>
                        <label className="slot-field">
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
                      </li>
                    )}
                  </Paged>
                </>
              ) : (
                <p className="text-sm font-semibold">Recoge a tu mascota de la Guardería para decorar su isla.</p>
              )}
            </section>
          )}

          {category === "material" && (
            <section className="mt-3">
              <p className="text-sm font-semibold mb-1">
                Los materiales los traen las graduadas de sus expediciones. Con ellos haces cosas para la casa que no están en la tienda.
              </p>
              {owned("material").length > 0 && (
                <ul className="material-row">
                  {owned("material").map((item) => (
                    <li key={item.id}>
                      <ItemSprite id={item.id} size={44} />
                      <span>{item.name}</span>
                      <strong>×{count(item)}</strong>
                    </li>
                  ))}
                </ul>
              )}
              <Paged list={crafts} size={3} label="Páginas de cosas para hacer" className="row-list">
                {(item) => {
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
                }}
              </Paged>
            </section>
          )}

          {category === "egg" && (
            <section className="mt-3">
              <Paged list={progress.eggs} size={tiles(progress.eggs.length)} label="Páginas de huevos" className="item-page">
                {(egg) => (
                  <li key={egg.id} className="item-tile">
                    <CreatureSprite speciesId={egg.speciesId} palette={egg.palette} size={64} />
                    <span>{egg.parentName ? `De ${egg.parentName}` : egg.origin === "expedicion" ? "De expedición" : getSpecies(egg.speciesId).name}</span>
                    <span className="text-xs font-bold">{PALETTES[egg.palette].name}</span>
                  </li>
                )}
              </Paged>
              <p className="mt-2 text-sm font-semibold">Esperan aquí hasta que no tengas mascota. Entonces eliges cuál incubar.</p>
            </section>
          )}
        </>
      ) : (
        <>
          <CategoryTabs shown={["food", "tool", "hat", "decor", "room", "egg"]} value={shopCategory} onChange={setShopCategory} />
          <Shop key={shopCategory} category={shopCategory} progress={progress} busy={busy} count={count} onBuy={(itemId) => void send("/api/progress", { op: "buy", itemId })} />
        </>
      )}
    </GameDialog>
  );
}
