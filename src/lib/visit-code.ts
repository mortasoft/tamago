import crypto from "node:crypto";

function getSecret(): string {
  return (
    process.env.VISIT_CODE_SECRET ||
    process.env.VAPID_PRIVATE_KEY ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "tamago-visit-salt"
  );
}

function formatCode(hex12: string): string {
  const up = hex12.toUpperCase();
  return `${up.slice(0, 4)}-${up.slice(4, 8)}-${up.slice(8, 12)}`;
}

/** Genera un código de visita determinista y firmado de 12 caracteres hex (XXXX-XXXX-XXXX). */
export function createVisitCode(userId: string): string {
  const prefix = userId.replace(/-/g, "").toLowerCase().slice(0, 8);
  const sig = crypto.createHmac("sha256", getSecret()).update(userId).digest("hex").slice(0, 4);
  return formatCode(prefix + sig);
}

/** Extrae y normaliza un código de visita desde texto plano o una URL completa `/visitar/...`. */
export function normalizeVisitCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const fromUrl = trimmed.match(/\/visitar\/([0-9a-f-\s]+)/i)?.[1] ?? trimmed;
  const clean = fromUrl.replace(/[-\s]/g, "").toLowerCase();
  if (!/^[0-9a-f]{12}$/.test(clean)) return null;
  return formatCode(clean);
}

/** Prefijo de 8 hex en minúsculas para buscar el usuario en base de datos. */
export function visitCodePrefix(normalizedCode: string): string {
  return normalizedCode.replace(/-/g, "").toLowerCase().slice(0, 8);
}

export function verifyVisitCode(userId: string, rawCode: string): boolean {
  const candidate = normalizeVisitCode(rawCode);
  if (!candidate) return false;
  const expected = createVisitCode(userId);
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
