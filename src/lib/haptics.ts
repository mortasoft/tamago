export function vibrate(pattern: number | number[] = 18): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignorar si el navegador bloquea la vibración
  }
}
