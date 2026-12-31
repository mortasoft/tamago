"use client";

import { useCallback, useEffect, useState } from "react";

/** Carga un recurso y distingue "vacío" de "no se pudo cargar". */
export function useRemote<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const reload = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setData((await res.json()) as T);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [url]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, status, reload };
}
