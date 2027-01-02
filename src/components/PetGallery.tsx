"use client";

import { ArrowDown, ArrowLeft, ChevronLeft, ChevronRight, Moon, Network, Pause, Play, RotateCw, Sun, ZoomIn, ZoomOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { evolutionPath } from "@/lib/game/evolution-paths";
import { ITEMS } from "@/lib/game/items";
import { PALETTES, type PaletteId } from "@/lib/game/personality";
import { EGG_SPECIES_BY_ID, getSpecies, LINEAGE_LABELS, LINEAGE_ORDER, SPECIES_CATALOG, STAGE_LABELS } from "@/lib/game/species";
import type { LineageId, Stage } from "@/lib/game/types";
import { EGG_POSES, GalleryScene, GESTURES, STATES, type GalleryInfo } from "@/lib/world/gallery-scene";
import { CreatureSprite } from "./PixelSprite";

const STAGES: Stage[] = ["egg", "baby", "child", "teen", "adult"];
// El huevo genérico y el de Fantasía son el mismo.
const ALL = LINEAGE_ORDER.flatMap((lineage) => [...Object.values(EGG_SPECIES_BY_ID).filter((s) => s.id !== "egg"), ...SPECIES_CATALOG.filter((s) => s.stage !== "egg")].filter((s) => s.lineage === lineage));
const HATS = Object.values(ITEMS).filter((i) => i.kind === "hat");
const VIEWS = [
  { label: "Frente", yaw: 0 },
  { label: "Tres cuartos", yaw: 0.65 },
  { label: "Lado", yaw: Math.PI / 2 },
  { label: "Espalda", yaw: Math.PI },
];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-[#2f6fed] focus-visible:ring-offset-2";
const FIELD = `min-h-11 w-full rounded-xl border border-[#b9c3dd] bg-white px-3 font-bold ${FOCUS}`;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`min-h-10 rounded-xl px-3 text-sm font-bold transition-colors ${FOCUS} ${on ? "bg-[#1f2438] text-white" : "bg-[#e6ecf9] hover:bg-[#d3ddf3]"}`}>
      {children}
    </button>
  );
}

function Tool({ label, onClick, on, children }: { label: string; onClick: () => void; on?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onClick} className={`grid size-11 place-items-center rounded-xl transition-colors ${FOCUS} ${on ? "bg-[#1f2438] text-white" : "bg-white text-[#1f2438] hover:bg-[#e6ecf9]"}`}>
      {children}
    </button>
  );
}

/** Galería de desarrollo: todas las mascotas y huevos, con cada estado, gesto, color y sombrero. */
export function PetGallery() {
  const [selected, setSelected] = useState("pollito");
  const [lineage, setLineage] = useState<"all" | LineageId>("all");
  const [stage, setStage] = useState<"all" | Stage>("all");
  const [query, setQuery] = useState("");
  const [palette, setPalette] = useState<PaletteId>("normal");
  const [hat, setHat] = useState("");
  const [pose, setPose] = useState("tranquila");
  const [eggPose, setEggPose] = useState<keyof typeof EGG_POSES>("tibio");
  const [view, setView] = useState(0);
  const [turning, setTurning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [night, setNight] = useState(false);
  const [info, setInfo] = useState<GalleryInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [panel, setPanel] = useState<"catalog" | "evolution">("catalog");
  const side = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<GalleryScene | null>(null);

  const species = getSpecies(selected);
  const isEgg = species.stage === "egg";
  const list = useMemo(() => {
    const q = plain(query.trim());
    return ALL.filter((s) => (lineage === "all" || s.lineage === lineage) && (stage === "all" || s.stage === stage) && (!q || plain(`${s.name} ${s.id} ${s.title}`).includes(q)));
  }, [lineage, stage, query]);

  const path = useMemo(() => evolutionPath(species.lineage), [species.lineage]);

  // La mascota elegida va en la dirección: se puede recargar o compartir.
  const choose = (id: string) => {
    setSelected(id);
    window.history.replaceState(null, "", `#${id}`);
  };
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      if (ALL.some((s) => s.id === id)) setSelected(id);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    // Lienzo nuevo en cada montaje: uno cuyo contexto se ha soltado no se puede reutilizar.
    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full cursor-grab touch-none active:cursor-grabbing";
    host.current!.append(canvas);
    try {
      scene.current = new GalleryScene(canvas);
    } catch {
      setFailed(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
      canvas.remove();
    };
  }, []);

  const shownPose = isEgg ? eggPose : pose;
  const flying = shownPose === "vuela";
  useEffect(() => {
    if (scene.current) setInfo(scene.current.show(selected, palette, hat || null, shownPose));
  }, [selected, palette, hat, shownPose]);
  useEffect(() => scene.current?.view(VIEWS[view].yaw), [selected, view, flying]);
  useEffect(() => {
    if (!scene.current) return;
    scene.current.turning = turning;
    scene.current.paused = paused;
  }, [turning, paused]);

  const step = (by: number) => {
    // Con la línea evolutiva abierta, las flechas la recorren de huevo a adulto.
    const ids = panel === "evolution" ? path.flatMap((s) => s.options.map((o) => o.id)) : list.map((s) => s.id);
    if (!ids.length) return;
    const at = ids.indexOf(selected);
    choose(ids[at < 0 ? 0 : (at + by + ids.length) % ids.length]);
  };
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, select")) return;
      if (e.key === "ArrowLeft") stepRef.current(-1);
      else if (e.key === "ArrowRight") stepRef.current(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const gestures = Object.entries(GESTURES).filter(([, g]) => !("flier" in g) || info?.flier);
  return (
    <main className="min-h-dvh bg-[#eef3fc] text-[#1f2438] lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(24rem,34rem)] lg:overflow-hidden">
      <section aria-label="Visor" className="flex flex-col lg:min-h-0">
        <div className={`relative h-[52dvh] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1 ${night ? "bg-linear-to-b from-[#1b1f4a] to-[#4d4f9c]" : "bg-linear-to-b from-[#8fd0ff] to-[#e6f6d8]"}`}>
          <div ref={host} className="absolute inset-0" />
          {failed && <p className="absolute inset-0 grid place-items-center p-6 text-center font-bold">Este navegador no puede mostrar 3D. Activa la aceleración gráfica y recarga la página.</p>}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3">
            <div className="pointer-events-auto rounded-2xl bg-white px-4 py-2.5 shadow-(--lift)">
              <h1 className="font-display text-lg leading-tight">{species.name}</h1>
              <p className="text-sm font-bold text-[#454c66]">
                {LINEAGE_LABELS[species.lineage]}, {STAGE_LABELS[species.stage].toLowerCase()}
              </p>
              <p className="hidden text-xs font-bold text-[#454c66] tabular-nums sm:block">
                <code>{species.id}</code>
                {info && ` · ${Math.round(info.triangles).toLocaleString("es")} triángulos · ${info.width.toFixed(1)} × ${info.height.toFixed(1)}`}
              </p>
            </div>
            <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5">
              <Link href="/" className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-3 text-sm font-bold shadow-(--lift) ${FOCUS}`}>
                <ArrowLeft size={18} aria-hidden /> Volver al juego
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPanel("evolution");
                  side.current?.scrollIntoView({ block: "start" });
                }}
                className={`flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 text-sm font-bold shadow-(--lift) ${FOCUS}`}
              >
                <Network size={18} aria-hidden /> Línea evolutiva
              </button>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between">
            <div className="pointer-events-auto flex gap-1.5">
              <Tool label="Mascota anterior" onClick={() => step(-1)}><ChevronLeft size={22} /></Tool>
              <Tool label="Mascota siguiente" onClick={() => step(1)}><ChevronRight size={22} /></Tool>
            </div>
            <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5">
              <Tool label={paused ? "Reanudar" : "Pausar"} on={paused} onClick={() => setPaused(!paused)}>{paused ? <Play size={20} /> : <Pause size={20} />}</Tool>
              <Tool label="Girar sola" on={turning} onClick={() => setTurning(!turning)}><RotateCw size={20} /></Tool>
              <Tool label={night ? "Fondo de día" : "Fondo de noche"} onClick={() => setNight(!night)}>{night ? <Sun size={20} /> : <Moon size={20} />}</Tool>
              <Tool label="Acercar" onClick={() => scene.current?.zoom(0.8)}><ZoomIn size={20} /></Tool>
              <Tool label="Alejar" onClick={() => scene.current?.zoom(1.25)}><ZoomOut size={20} /></Tool>
            </div>
          </div>
        </div>

        <div className="space-y-3 bg-white p-4 lg:max-h-[42dvh] lg:overflow-y-auto">
          <div role="group" aria-label="Vista" className="flex flex-wrap gap-1.5">
            {VIEWS.map((v, i) => (
              <Chip key={v.label} on={view === i} onClick={() => (view === i ? scene.current?.view(v.yaw) : setView(i))}>{v.label}</Chip>
            ))}
          </div>
          {isEgg ? (
            <div role="group" aria-label="Momento del huevo" className="flex flex-wrap gap-1.5">
              {Object.entries(EGG_POSES).map(([id, p]) => <Chip key={id} on={eggPose === id} onClick={() => setEggPose(id as keyof typeof EGG_POSES)}>{p.label}</Chip>)}
            </div>
          ) : (
            <>
              <h2 className="pt-1 font-extrabold">Estado</h2>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(STATES).map(([id, p]) => <Chip key={id} on={pose === id} onClick={() => setPose(id)}>{p.label}</Chip>)}
              </div>
              <h2 className="pt-1 font-extrabold">Gesto</h2>
              <div className="flex flex-wrap gap-1.5">
                {gestures.map(([id, p]) => <Chip key={id} on={pose === id} onClick={() => setPose(id)}>{p.label}</Chip>)}
              </div>
            </>
          )}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <label className="space-y-1 text-sm font-extrabold">
              Color
              <select value={palette} onChange={(e) => setPalette(e.target.value as PaletteId)} className={FIELD}>
                {Object.entries(PALETTES).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm font-extrabold">
              Sombrero
              <select value={hat} onChange={(e) => setHat(e.target.value)} disabled={isEgg} className={`${FIELD} disabled:opacity-50`}>
                <option value="">El suyo</option>
                {HATS.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </label>
          </div>
        </div>
      </section>

      <section ref={side} aria-label="Mascotas" className="flex flex-col border-[#cdd6ea] lg:min-h-0 lg:border-l">
        <div role="group" aria-label="Qué mostrar" className="flex gap-1.5 px-4 pt-4">
          <Chip on={panel === "catalog"} onClick={() => setPanel("catalog")}>Catálogo</Chip>
          <Chip on={panel === "evolution"} onClick={() => setPanel("evolution")}>Línea evolutiva</Chip>
        </div>
        {panel === "evolution" ? (
          <div className="p-4 pb-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <select aria-label="Línea evolutiva" value={species.lineage} onChange={(e) => choose(evolutionPath(e.target.value as LineageId)[0].options[0].id)} className={FIELD}>
              {LINEAGE_ORDER.map((l) => <option key={l} value={l}>{LINEAGE_LABELS[l]}</option>)}
            </select>
            <p className="mt-3 text-sm font-semibold text-[#454c66]">Cada cambio depende de cómo se la cuida, no de la forma anterior: cualquier niño puede llegar a cualquier adolescente de su línea.</p>
            <ol className="mt-4">
              {path.map((s) => (
                <li key={s.stage}>
                  {s.needs && (
                    <p className="my-2 flex items-center justify-center gap-2 text-sm font-bold text-[#454c66]">
                      <ArrowDown size={20} aria-hidden /> {s.needs}
                    </p>
                  )}
                  <h2 className="mb-1.5 text-center font-display">{STAGE_LABELS[s.stage]}</h2>
                  <ul className="flex flex-wrap justify-center gap-1.5">
                    {s.options.map((o) => (
                      <li key={o.id} className="w-[calc(50%-0.1875rem)] max-w-44 sm:w-36">
                        <button type="button" aria-pressed={selected === o.id} onClick={() => choose(o.id)} className={`flex h-full w-full flex-col items-center rounded-2xl p-2 pb-2.5 text-center transition-colors ${FOCUS} ${selected === o.id ? "bg-[#ffd23f]" : "bg-white hover:bg-[#dbe5f8]"}`}>
                          <CreatureSprite speciesId={o.id} turn={-VIEWS[view].yaw} palette={palette} hat={s.stage === "egg" ? null : hat || null} size={104} />
                          <span className="text-sm leading-tight font-extrabold">{getSpecies(o.id).name}</span>
                          {o.when.map((w) => <span key={w} className="mt-1 text-xs leading-snug font-semibold text-[#3a415c]">{w}</span>)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 p-4 pb-3">
              <input type="search" aria-label="Buscar mascota" placeholder="Buscar por nombre" value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} col-span-2 placeholder:text-[#5b6380]`} />
              <select aria-label="Línea" value={lineage} onChange={(e) => setLineage(e.target.value as "all" | LineageId)} className={FIELD}>
                <option value="all">Todas las líneas</option>
                {LINEAGE_ORDER.map((l) => <option key={l} value={l}>{LINEAGE_LABELS[l]}</option>)}
              </select>
              <select aria-label="Etapa" value={stage} onChange={(e) => setStage(e.target.value as "all" | Stage)} className={FIELD}>
                <option value="all">Todas las etapas</option>
                {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
              </select>
            </div>
            <div className="space-y-5 px-4 pb-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              {!list.length && <p className="py-10 text-center font-bold">Ninguna mascota coincide. Prueba con otro nombre o quita los filtros.</p>}
              {LINEAGE_ORDER.filter((l) => list.some((s) => s.lineage === l)).map((l) => (
                <div key={l}>
                  <h2 className="mb-1.5 font-display">{LINEAGE_LABELS[l]}</h2>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-1.5">
                    {list.filter((s) => s.lineage === l).map((s) => (
                      <li key={s.id}>
                        <button type="button" aria-pressed={selected === s.id} onClick={() => choose(s.id)} className={`flex h-full w-full flex-col items-center rounded-2xl p-1.5 pb-2 transition-colors ${FOCUS} ${selected === s.id ? "bg-[#ffd23f]" : "hover:bg-[#dbe5f8]"}`}>
                          <CreatureSprite speciesId={s.id} turn={-VIEWS[view].yaw} palette={palette} hat={s.stage === "egg" ? null : hat || null} size={88} />
                          <span className="text-center text-sm leading-tight font-bold">{s.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
