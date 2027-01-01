"use client";

import { useEffect, useState } from "react";
import { SPECIES_CATALOG } from "@/lib/game/species";
import { LoginShowcase } from "./LoginShowcase";

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    "El acceso con Google aún no está disponible. Inténtalo más tarde.",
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
  const [leaving, setLeaving] = useState(false);
  const [devError, setDevError] = useState<string | null>(null);

  // Al volver atrás desde Google el navegador puede restaurar la página tal como estaba.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setLeaving(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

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
    <main className="hud hud-login">
      <LoginShowcase />
      <div className="login-panel">
        <p className="login-pitch">Cuida un huevo, mira cómo crece y descubre {SPECIES_CATALOG.length} criaturas en sus islas.</p>

        {displayError && (
          <div role="alert" className="error-notice">
            {displayError}
          </div>
        )}

        <a
          href="/api/auth/google"
          className="google-button"
          aria-busy={leaving}
          onClick={(e) => {
            if (leaving) e.preventDefault();
            else if (!e.ctrlKey && !e.metaKey && !e.shiftKey) setLeaving(true);
          }}
        >
          <span className="google-mark">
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
          </span>
          {leaving ? "Abriendo Google..." : "Continuar con Google"}
        </a>

        {isDev && (
          <button type="button" onClick={handleDevLogin} disabled={loadingDev} className="login-dev">
            {loadingDev ? "Entrando..." : "Entrar en modo desarrollo"}
          </button>
        )}

        <p className="text-xs font-bold text-center text-[#454c66]">
          Se guarda en tu cuenta, se instala en tu móvil y te avisa si te necesita.
        </p>
      </div>
    </main>
  );
}
