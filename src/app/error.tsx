"use client";

import { useEffect } from "react";

/** Fallo del servidor al abrir el juego, por ejemplo si la base de datos no responde. */
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="hud hud-login">
      <div className="world" aria-hidden />
      <div className="hud-bottom">
        <div className="sheet" role="alert">
          <div>
            <h1 className="font-display text-2xl leading-tight">No pudimos abrir tu partida</h1>
            <p className="mt-2 text-sm font-bold">
              El servidor tiene un problema. Tu sesión sigue abierta y tu mascota está guardada. Inténtalo de nuevo en un momento.
            </p>
          </div>
          <button type="button" className="cta" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </div>
      </div>
    </main>
  );
}
