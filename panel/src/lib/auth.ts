// Sesión mínima de un solo usuario: cookie firmada con HMAC (Web Crypto, válido en proxy y en servidor).
export const SESSION_COOKIE = "rr_session";
const MAX_AGE_DAYS = 30;

const encoder = new TextEncoder();

/** En producción el panel no funciona sin un SESSION_SECRET largo: así nadie puede fabricar una sesión. */
function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) return null;
  return secret || "dev-secret-cambia-esto";
}

async function hmac(value: string) {
  const secret = sessionSecret();
  if (!secret) throw new Error("Falta SESSION_SECRET (mínimo 32 caracteres) en producción");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Buffer.from(sig).toString("base64url");
}

export async function createSessionToken() {
  const expires = Date.now() + MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const payload = String(expires);
  return `${payload}.${await hmac(payload)}`;
}

export async function verifySessionToken(token: string | undefined) {
  if (!token || !sessionSecret()) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  if (!(Number(payload) > Date.now())) return false;
  return safeEqual(await hmac(payload), sig);
}

/** Comparación en tiempo constante (no da pistas por lo que tarda). */
export function safeEqual(a: string, b: string) {
  const x = encoder.encode(a), y = encoder.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export const sessionMaxAge = MAX_AGE_DAYS * 24 * 60 * 60;
