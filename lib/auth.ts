export const COOKIE = "staff_session";
export const ROLES = ["ADMIN", "KITCHEN", "CASHIER"] as const;
export type Role = (typeof ROLES)[number];
export const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

export type SessionData = { id: string; u: string; r: Role; exp: number };

const enc = new TextEncoder();

function b64url(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Thiếu AUTH_SECRET trong biến môi trường");
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSession(
  data: { id: string; u: string; r: Role },
  ttlHours = 12,
): Promise<string> {
  const payload = b64url(
    enc.encode(
      JSON.stringify({ ...data, exp: Date.now() + ttlHours * 3600_000 }),
    ),
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(),
    enc.encode(payload),
  );
  return `${payload}.${b64url(new Uint8Array(sig))}`;
}

export async function verifySession(
  token: string,
): Promise<SessionData | null> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const ok = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(),
    fromB64url(sig),
    enc.encode(payload),
  );
  if (!ok) return null;
  try {
    const data = JSON.parse(
      new TextDecoder().decode(fromB64url(payload)),
    ) as SessionData;
    return Date.now() > data.exp ? null : data;
  } catch {
    return null;
  }
}
