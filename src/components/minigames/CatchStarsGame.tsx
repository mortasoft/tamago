"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { playSound } from "@/lib/audio";
import { CreatureSprite, IconSprite } from "../PixelSprite";

interface Props {
  speciesId: string;
  onFinish: (won: boolean, score: number) => void;
  onCancel: () => void;
}

interface Star {
  id: number;
  lane: number; // 0, 1, 2
  y: number; // 0..100
  kind: "star" | "poop";
}

export function CatchStarsGame({ speciesId, onFinish, onCancel }: Props) {
  const [lane, setLane] = useState(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(18);
  const [stars, setStars] = useState<Star[]>([]);
  const laneRef = useRef(1);
  const scoreRef = useRef(0);
  const idRef = useRef(1);
  const finishedRef = useRef(false);

  useEffect(() => {
    laneRef.current = lane;
  }, [lane]);

  useEffect(() => {
    if (score > scoreRef.current) playSound("star", { rate: 2 ** ((score % 12) / 12) });
    else if (score < scoreRef.current) playSound("bad");
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    if (timeLeft > 0 && timeLeft <= 5) playSound("tick", { rate: timeLeft === 1 ? 1.5 : 1 });
  }, [timeLeft]);

  const firstLane = useRef(true);
  useEffect(() => {
    if (!firstLane.current) playSound("step");
    firstLane.current = false;
  }, [lane]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setStars((prev) => {
        const next: Star[] = [];
        for (const s of prev) {
          const ny = s.y + 8;
          if (ny >= 78 && ny <= 96 && s.lane === laneRef.current) {
            if (s.kind === "star") {
              setScore((v) => v + 1);
            } else {
              setScore((v) => Math.max(0, v - 1));
            }
            continue;
          }
          if (ny < 105) {
            next.push({ ...s, y: ny });
          }
        }
        return next;
      });
    }, 120);

    const spawner = window.setInterval(() => {
      const nextLane = Math.floor(Math.random() * 3);
      const isPoop = Math.random() < 0.24;
      setStars((prev) => [
        ...prev,
        { id: idRef.current++, lane: nextLane, y: 0, kind: isPoop ? "poop" : "star" },
      ]);
    }, 760);

    const timer = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (!finishedRef.current) {
            finishedRef.current = true;
            window.setTimeout(() => {
              onFinish(scoreRef.current >= 5, scoreRef.current);
            }, 50);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(tick);
      window.clearInterval(spawner);
      window.clearInterval(timer);
    };
  }, [onFinish]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        setLane((l) => Math.max(0, l - 1));
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        setLane((l) => Math.min(2, l + 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex flex-col items-center gap-2.5 text-center">
      <div className="flex items-center justify-between w-full font-display text-xs text-[#1f2438]">
        <span>Estrellas {score}</span>
        <span>{timeLeft} s</span>
      </div>

      <div className="relative w-full h-64 short:h-[42dvh] rounded-xl bg-white/40 border-2 border-[#1f2438]/15 overflow-hidden">
        {stars.map((s) => (
          <div
            key={s.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 transition-[top] duration-[120ms] ease-linear"
            style={{
              left: `${(s.lane + 0.5) * (100 / 3)}%`,
              top: `${s.y}%`,
            }}
          >
            <IconSprite name={s.kind} size={44} />
          </div>
        ))}

        <div
          className="absolute bottom-1 -translate-x-1/2 transition-all duration-100"
          style={{ left: `${(lane + 0.5) * (100 / 3)}%` }}
        >
          <CreatureSprite speciesId={speciesId} size={76} turn={0} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full">
        <button
          type="button"
          aria-label="Mover a la izquierda"
          onClick={() => setLane((l) => Math.max(0, l - 1))}
          className="rounded-xl min-h-11 flex items-center justify-center gap-1 bg-[#4dabf7] text-[#08263f] font-display text-xs py-2.5 toy-button transition"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl bg-white/80 text-[#1f2438] font-bold text-xs py-2.5 border border-[#1f2438]/15"
        >
          Salir
        </button>
        <button
          type="button"
          aria-label="Mover a la derecha"
          onClick={() => setLane((l) => Math.min(2, l + 1))}
          className="rounded-xl min-h-11 flex items-center justify-center gap-1 bg-[#ff85b3] text-[#4a0a28] font-display text-xs py-2.5 toy-button transition"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
