"use client";

import { Clock, ShieldCheck, Sparkles } from "lucide-react";
import { GameDialog } from "./GameDialog";

interface DaycareIntroModalProps {
  petName: string;
  onClose: () => void;
}

export function DaycareIntroModal({ petName, onClose }: DaycareIntroModalProps) {
  return (
    <GameDialog
      title="¿Qué es la Guardería?"
      subtitle={`${petName} descansará a salvo aquí`}
      maxWidth={440}
      onClose={onClose}
    >
      <ul className="space-y-3 text-sm">
        <li className="flex items-start gap-3">
          <Clock className="w-5 h-5 shrink-0 mt-0.5 text-[#3b6fd8]" aria-hidden />
          <div>
            <p className="font-extrabold">El tiempo se detiene</p>
            <p className="font-semibold opacity-85">
              Mientras {petName} esté en la Guardería, no le dará hambre, no se ensuciará, no enfermará ni envejecerá.
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-emerald-700" aria-hidden />
          <div>
            <p className="font-extrabold">Perfecta si no puedes entrar</p>
            <p className="font-semibold opacity-85">
              Úsala cuando estés ocupado, en clases, trabajando o de viaje sin riesgo de que sufra descuidos.
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 shrink-0 mt-0.5 text-[#d98a12]" aria-hidden />
          <div>
            <p className="font-extrabold">Regresa cuando quieras</p>
            <p className="font-semibold opacity-85">
              Pulsa <strong>«Recoger de la Guardería»</strong> en la parte inferior para volver a su isla y continuar justo donde lo dejaste.
            </p>
          </div>
        </li>
      </ul>
      <button type="button" onClick={onClose} className="cta mt-5">
        Entendido
      </button>
    </GameDialog>
  );
}
