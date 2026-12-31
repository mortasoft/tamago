"use client";

import { useState } from "react";
import { CreatureSprite } from "./PixelSprite";

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "Google OAuth aún no está configurado en el servidor (.env).",
  oauth_state: "La sesión de inicio con Google expiró. Intenta de nuevo.",
  oauth_token: "No se pudo validar el acceso con Google.",
  oauth_profile: "No se pudo leer tu perfil de Google.",
  oauth_error: "Ocurrió un error inesperado al iniciar sesión.",
};

export function LoginScreen({
  isDev,
  errorCode,
}: {
  isDev: boolean;
  errorCode?: string | null;
}) {
  const [loadingDev, setLoadingDev] = useState(false);
  const [devError, setDevError] = useState<string | null>(null);

  async function handleDevLogin() {
    setLoadingDev(true);
    setDevError(null);
    try {
      const res = await fetch("/api/auth/dev-login", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDevError(data.error ?? "No se pudo iniciar sesión en modo desarrollo.");
        return;
      }
      window.location.href = "/";
    } catch {
      setDevError("Error de red al conectar con el servidor.");
    } finally {
      setLoadingDev(false);
    }
  }

  const displayError = devError ?? (errorCode ? ERROR_MESSAGES[errorCode] : null);

  return (
    <main className="min-h-dvh flex items-center justify-center p-4 sm:p-6">
      <div
        className="tamago-shell-frame rounded-[clamp(2.4rem,9cqw,4.6rem)] p-[clamp(1.25rem,5cqw,2.5rem)] shell-3d border-4 flex flex-col items-center text-center"
        style={{
          background:
            "linear-gradient(155deg, #ffb6d2 0%, #ff85b3 45%, #e65c96 100%)",
          borderColor: "#b83b72",
        }}
      >
        <div className="mb-3 flex flex-col items-center">
          <div className="w-[clamp(2.25rem,8cqw,3.5rem)] h-[clamp(2.25rem,8cqw,3.5rem)] rounded-full border-4 border-[#b83b72]/70 bg-white/40 mb-2 shadow-inner" />
          <h1 className="font-pixel text-[clamp(1.75rem,7.5cqw,3rem)] tracking-wider text-[#6e173f] drop-shadow-sm">
            TAMAGO
          </h1>
          <p className="text-[clamp(0.7rem,2.7cqw,0.95rem)] font-extrabold uppercase tracking-widest text-[#7d1f4b]/85 mt-1">
            Mascota Virtual Pixel Art
          </p>
        </div>

        <div className="w-full rounded-[clamp(1.5rem,5cqw,2.25rem)] p-[clamp(0.75rem,3cqw,1.25rem)] bg-[#fff1f6] border-4 border-[#d14f88] shadow-inner mb-5">
          <div className="lcd-screen rounded-2xl p-[clamp(1.25rem,5cqw,2.25rem)] flex flex-col items-center justify-center overflow-hidden">
            <div className="lcd-scanlines absolute inset-0 rounded-2xl" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="animate-egg-wobble">
                <CreatureSprite
                  speciesId="egg"
                  size={116}
                  className="w-[clamp(116px,32cqw,230px)] h-[clamp(116px,32cqw,230px)]"
                  label="Huevo Tamago"
                />
              </div>
              <p className="font-pixel text-[clamp(0.7rem,2.8cqw,1.1rem)] text-[#2a4230] mt-2 tracking-wide">
                ¡UN HUEVO TE ESPERA!
              </p>
              <p className="text-[clamp(0.75rem,2.9cqw,1rem)] font-bold text-[#35543c] mt-1 max-w-[340px]">
                Cuídalo, límpialo, juega minijuegos y descubre las 16 evoluciones.
              </p>
            </div>
          </div>
        </div>

        {displayError && (
          <div className="w-full mb-4 rounded-xl bg-white/95 border-2 border-rose-400 px-3 py-2 text-xs font-bold text-rose-700">
            {displayError}
          </div>
        )}

        <div className="w-full flex flex-col gap-3">
          <a
            href="/api/auth/google"
            className="w-full shell-btn flex items-center justify-center gap-3 rounded-2xl bg-white hover:bg-rose-50 border-2 border-[#b83b72]/40 px-4 py-3 text-sm font-extrabold text-[#1f2438]"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Continuar con Google
          </a>

          {isDev && (
            <button
              type="button"
              onClick={handleDevLogin}
              disabled={loadingDev}
              className="w-full shell-btn rounded-2xl bg-[#ffe08a] hover:bg-[#ffd566] border-2 border-[#c49022] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#4f3205] disabled:opacity-60"
            >
              {loadingDev ? "Entrando..." : "Entrar en modo desarrollo"}
            </button>
          )}
        </div>

        <p className="mt-5 text-[11px] font-bold text-[#6e173f]/80">
          Sincronizado en la nube · PWA instalable · Web Push
        </p>
      </div>
    </main>
  );
}
