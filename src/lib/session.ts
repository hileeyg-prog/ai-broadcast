// 작가 전용 잠금: 작가가 정한 접속 암호(APP_PASSCODE)를 한 번 넣으면 90일 동안 기억한다.
export const COOKIE = "ab_session";
async function hmac(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const gateOn = () => !!process.env.APP_PASSCODE;
const secret = () => (process.env.APP_SECRET || "") + (process.env.APP_PASSCODE || "");
export async function makeToken() { const t = Date.now().toString(36); return `${t}.${await hmac(secret(), t)}`; }
export async function validToken(v?: string) {
  if (!v) return false; const [t, s] = v.split(".");
  if (!t || !s || Date.now() - parseInt(t, 36) > 90 * 864e5) return false;
  return s === (await hmac(secret(), t));
}
