/** Preferencia local de gráficos suaves / ahorro de batería para dispositivos móviles. */

const BATTERY_SAVER_KEY = "tamago-battery-saver";

export function readBatterySaver(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(BATTERY_SAVER_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveBatterySaver(on: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BATTERY_SAVER_KEY, on ? "1" : "0");
  } catch {
    // Sin almacenamiento disponible.
  }
}
