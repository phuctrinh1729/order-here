export const COOKIE = "admin_session";

// Token được tạo bằng HMAC từ mật khẩu, nên không lộ mật khẩu trong cookie
export async function makeToken(): Promise<string> {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return "";
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(process.env.ADMIN_USER ?? "admin"),
  );
  return Array.from(new Uint8Array(sig), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
