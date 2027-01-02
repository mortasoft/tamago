"use client";

import { Cloud, CloudRain, GraduationCap, Heart, Moon, Snowflake, Sparkles, Sun, Swords } from "lucide-react";
import { useState } from "react";
import { getWeather, WEATHER_LABELS, type Weather } from "@/lib/game/calendar";
import type { DailyChallenger } from "@/lib/game/challenger";
import { previewTravel } from "@/lib/game/travel";
import { getWeatherBonus } from "@/lib/game/weather-effects";
import type { PetDTO, ResidentDTO } from "@/lib/game/types";
import { ARCHIPELAGO_ROUTES, getMapNode } from "@/lib/world/archipelago";
import { ISLAND_GAME_GOALS, ISLAND_GAMES } from "@/lib/world/games/goals";
import { ISLANDS, type IslandId } from "@/lib/world/island-list";
import { GameDialog } from "./GameDialog";
import { IslandPortrait } from "./PixelSprite";

function WeatherIcon({ weather }: { weather: Weather }) {
  const cls = "w-3.5 h-3.5 shrink-0";
  if (weather === "sol" || weather === "arcoiris") return <Sun className={cls} aria-hidden />;
  if (weather === "nubes" || weather === "niebla") return <Cloud className={cls} aria-hidden />;
  if (weather === "lluvia") return <CloudRain className={cls} aria-hidden />;
  if (weather === "nevada") return <Snowflake className={cls} aria-hidden />;
  return <Moon className={cls} aria-hidden />;
}

export function TravelModal({
  current,
  day,
  favorite,
  pet,
  coins = 0,
  residents,
  challenger,
  onTravel,
  onClose,
}: {
  current: IslandId;
  day: string;
  /** Isla preferida, si ya se ha descubierto. */
  favorite: IslandId | null;
  pet?: PetDTO | null;
  coins?: number;
  residents: ResidentDTO[];
  challenger?: (DailyChallenger & { doneToday: boolean }) | null;
  onTravel: (id: IslandId) => void;
  onClose: () => void;
}) {
  const [focused, setFocused] = useState<IslandId>(
    ISLANDS.some((i) => i.id === current) ? current : "pradera"
  );

  const selected = ISLANDS.find((i) => i.id === focused) ?? ISLANDS[0];
  const selectedWeather = getWeather(day, selected.id);
  const selectedBonus = getWeatherBonus(selectedWeather);
  const selectedGame = ISLAND_GAMES.find((g) => g.island === selected.id);
  const selectedResidents = residents.filter((r) => r.island === selected.id);
  const isHere = selected.id === current;
  const rivalHere = Boolean(challenger && !challenger.doneToday && challenger.island === selected.id);
  const travelPreview = pet ? previewTravel(pet, selected.id, selectedWeather, coins, new Date()) : null;
  const canGoSelected = !isHere && (travelPreview ? travelPreview.canTravel : true);

  return (
    <GameDialog title="Archipiélago" subtitle="Elige una isla en el mapa · el clima cambia cada día" maxWidth={680} onClose={onClose}>
      <div className="archipelago-map" role="group" aria-label="Mapa del archipiélago">
        <svg className="archipelago-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {ARCHIPELAGO_ROUTES.map(([from, to]) => {
            const a = getMapNode(from);
            const b = getMapNode(to);
            if (!a || !b) return null;
            const hot = from === focused || to === focused;
            return (
              <line
                key={`${from}-${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={hot ? "route-active" : "route-idle"}
              />
            );
          })}
        </svg>

        {ISLANDS.map((island) => {
          const node = getMapNode(island.id)!;
          const weather = getWeather(day, island.id);
          const count = residents.filter((r) => r.island === island.id).length;
          const isCurrent = island.id === current;
          const isFav = island.id === favorite;
          const isSelected = island.id === focused;
          const hasRival = Boolean(challenger && !challenger.doneToday && challenger.island === island.id);

          return (
            <button
              key={island.id}
              type="button"
              aria-pressed={isSelected}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              onClick={() => setFocused(island.id)}
              onDoubleClick={() => {
                if (!isCurrent && (!pet || previewTravel(pet, island.id, weather, coins, new Date()).canTravel)) {
                  onTravel(island.id);
                }
              }}
              className={`archipelago-node ${isSelected ? "is-selected" : ""}`}
              data-island={island.id}
            >
              <span className="archipelago-thumb">
                <IslandPortrait id={island.id} className="w-16 h-16 sm:w-20 sm:h-20" />
                <span className="archipelago-weather" title={WEATHER_LABELS[weather]}>
                  <WeatherIcon weather={weather} />
                </span>
                {isCurrent && <span className="archipelago-here">Aquí</span>}
                {isFav && (
                  <span className="archipelago-fav" title="Isla preferida">
                    <Heart className="w-3.5 h-3.5 fill-[#ec4481] text-[#ec4481]" aria-hidden />
                  </span>
                )}
                {count > 0 && (
                  <span className="archipelago-res" title={`${count} graduada(s)`}>
                    <GraduationCap className="w-3 h-3" aria-hidden />
                    {count}
                  </span>
                )}
                {hasRival && (
                  <span className="archipelago-rival" title={`Retador de hoy: ${challenger!.name}`}>
                    <Swords className="w-3 h-3" aria-hidden />
                  </span>
                )}
              </span>
              <span className="archipelago-label font-display">{island.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tarjeta de detalle de la isla enfocada */}
      <div className="archipelago-card mt-3" data-island={selected.id}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg leading-tight">{selected.name}</h3>
            <span className="archipelago-chip">
              <WeatherIcon weather={selectedWeather} />
              {WEATHER_LABELS[selectedWeather]}
            </span>
            {selectedBonus.badgeLabel && (
              <span className="archipelago-chip archipelago-chip-bonus">
                <Sparkles className="w-3 h-3" aria-hidden />
                {selectedBonus.badgeLabel}
              </span>
            )}
            {rivalHere && (
              <span className="archipelago-chip archipelago-chip-rival">
                <Swords className="w-3 h-3" aria-hidden />
                Reto: {challenger!.name}
              </span>
            )}
            {selected.id === favorite && (
              <span className="archipelago-chip archipelago-chip-fav">
                <Heart className="w-3 h-3 fill-current" aria-hidden />
                Favorita
              </span>
            )}
          </div>
          {selectedGame && (
            <p className="text-xs font-bold mt-1 opacity-85">
              Minijuego: <strong>{selectedGame.name}</strong> (meta: {ISLAND_GAME_GOALS[selectedGame.id]} pts)
            </p>
          )}
          {selectedResidents.length > 0 && (
            <p className="text-xs font-bold mt-0.5 opacity-80">
              Viven aquí: {selectedResidents.map((r) => r.name).join(", ")}
            </p>
          )}
          {!isHere && travelPreview && (
            <div className="mt-2 space-y-1 text-xs font-bold">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="archipelago-chip">🪙 {travelPreview.coinsCost}</span>
                <span className="archipelago-chip">⚡ -{travelPreview.energyCost}</span>
                <span className="archipelago-chip">🍖 -{travelPreview.hungerCost}</span>
                {travelPreview.hygieneLoss > 0 && (
                  <span className="archipelago-chip">🌧️ -{travelPreview.hygieneLoss} higiene</span>
                )}
                {travelPreview.discounted && (
                  <span className="archipelago-chip archipelago-chip-fav">½ costo ({travelPreview.isFavorite ? "Favorita" : "Hogar"})</span>
                )}
                {travelPreview.harsh && (
                  <span className="archipelago-chip">❄️ Clima extremo</span>
                )}
              </div>
              {travelPreview.fatigued && (
                <p className="text-[#a30f34]">
                  {travelPreview.willSickenFromFatigue
                    ? `⚠️ 3.er viaje seguido: ¡enfermará por mareo! Descansa ${travelPreview.fatigueMinutesLeft} min.`
                    : `⚠️ Mareo de viaje: doble cansancio y -10 ánimo (se pasa en ${travelPreview.fatigueMinutesLeft} min).`}
                </p>
              )}
              {travelPreview.willSickenFromHarsh && !travelPreview.willSickenFromFatigue && (
                <p className="text-[#a30f34]">⚠️ Salud baja: el clima extremo puede resfriarla al llegar.</p>
              )}
              {travelPreview.blockedReason && (
                <p className="text-[#a30f34]">{travelPreview.blockedReason}</p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!canGoSelected}
          onClick={() => onTravel(selected.id)}
          className="archipelago-go shrink-0"
        >
          {isHere ? "Estás aquí" : `Viajar a ${selected.name}`}
        </button>
      </div>

      <div className="archipelago-card archipelago-home mt-2" data-island="casa">
        <IslandPortrait id="casa" className="w-14 h-14 -my-2 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-tight">Tu casa</h3>
          <p className="text-xs font-bold opacity-85">Decórala a tu gusto</p>
        </div>
        <button type="button" disabled={current === "casa"} onClick={() => onTravel("casa")} className="archipelago-go shrink-0">
          {current === "casa" ? "Estás aquí" : "Entrar"}
        </button>
      </div>
    </GameDialog>
  );
}
