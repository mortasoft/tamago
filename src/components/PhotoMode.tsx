"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { World, WorldAction } from "@/lib/world/world";
import { Notice, type Send } from "./game-ui";

const POSES: Array<{ action: WorldAction; label: string }> = [
  { action: "pose_wave", label: "Saluda" },
  { action: "pose_cheer", label: "Salta" },
  { action: "pose_look", label: "Mira" },
];

/** Cámara: se retiran los mandos, se elige una pose y se dispara. */
export function PhotoMode({
  worldRef,
  petName,
  asleep,
  onPose,
  onShoot,
  onSend,
  onClose,
}: {
  worldRef: RefObject<World | null>;
  petName: string;
  asleep: boolean;
  onPose: (action: WorldAction) => void;
  onShoot: () => void;
  onSend: Send;
  onClose: () => void;
}) {
  const [shot, setShot] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const shutterRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const world = worldRef.current;
    world?.setPhoto(true);
    shutterRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      world?.setPhoto(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [worldRef]);

  function shoot() {
    const world = worldRef.current;
    if (!world) return setNotice({ ok: false, message: "La cámara necesita gráficos 3D." });
    onShoot();
    setNotice(null);
    setSaved(false);
    setShot(world.capture());
  }

  async function save() {
    if (!shot || saving) return;
    setSaving(true);
    const result = await onSend("/api/album", { image: shot });
    setSaving(false);
    setSaved(result.ok);
    setNotice(result);
  }

  async function share() {
    if (!shot) return;
    const blob = await (await fetch(shot)).blob();
    const file = new File([blob], `${petName}.jpg`, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: petName }).catch(() => {});
      return;
    }
    const link = document.createElement("a");
    link.href = shot;
    link.download = file.name;
    link.click();
  }

  return (
    <div className="photo-mode" role="region" aria-label="Cámara">
      <button type="button" onClick={onClose} aria-label="Cerrar la cámara" className="photo-close">
        <X className="w-6 h-6" strokeWidth={2.6} aria-hidden />
      </button>
      {shot ? (
        <div className="photo-review">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shot} alt={`Foto recién hecha de ${petName}`} />
          <Notice value={notice} />
          <div className="grid grid-cols-3 gap-2 w-full">
            <button type="button" onClick={() => setShot(null)} className="quiet-button">
              Repetir
            </button>
            <button type="button" onClick={() => void share()} className="quiet-button">
              Compartir
            </button>
            <button type="button" disabled={saving || saved} onClick={() => void save()} className="cta">
              {saved ? "Guardada" : saving ? "Guardando" : "Guardar"}
            </button>
          </div>
        </div>
      ) : (
        <div className="photo-controls">
          <Notice value={notice} />
          {!asleep && (
            <div className="flex gap-2" role="group" aria-label="Pose">
              {POSES.map((p) => (
                <button key={p.action} type="button" onClick={() => onPose(p.action)} className="quiet-button">
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <button ref={shutterRef} type="button" onClick={shoot} aria-label="Hacer la foto" className="shutter">
            <Camera className="w-8 h-8" strokeWidth={2.2} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
