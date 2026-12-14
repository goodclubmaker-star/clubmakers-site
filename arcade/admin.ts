// Nangman Arcade additions; upstream Apache-2.0 notices remain in the image.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
const secret = process.env.NANGMAN_ADMIN_SECRET ?? "";
const enabled = secret.length >= 32;
const cookieName = "nangman_admin";
const signature = (s: string) => createHmac("sha256", secret).update(s).digest("hex");
function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x,y);
}
export function isAdmin(cookie: string | undefined): boolean {
  if (!enabled) return false;
  const value = (cookie ?? "").split(";").map(x => x.trim()).find(x => x.startsWith(cookieName+"="))?.slice(cookieName.length+1) ?? "";
  const [expiry, sig, extra] = value.split(".");
  return !extra && !!sig && /^\d+$/.test(expiry) && Number(expiry) > Date.now() && same(sig, signature(expiry));
}
let attempts = 0;
let windowStart = Date.now();
export async function adminLogin(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("cache-control","no-store");
  res.setHeader("content-security-policy","default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
  res.setHeader("x-content-type-options","nosniff");
  if (req.method === "GET") {
    res.writeHead(200, {"content-type":"text/html; charset=utf-8"});
    res.end('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>낭만오락실 진행자</title><h1>낭만오락실 진행자 입장</h1><form method="post"><label>관리자 비밀번호 <input type="password" name="secret" required autocomplete="current-password"></label><button>입장</button></form></html>');
    return;
  }
  if (req.method !== "POST" || !enabled) { res.writeHead(403); res.end(); return; }
  if (Date.now()-windowStart >= 60_000) { attempts=0; windowStart=Date.now(); }
  if (++attempts > 20) { res.writeHead(429); res.end("Try again later"); return; }
  let body = "";
  for await (const chunk of req) {
    body += String(chunk);
    if (body.length > 2048) { res.writeHead(413); res.end(); return; }
  }
  if (!same(new URLSearchParams(body).get("secret") ?? "", secret)) { res.writeHead(403); res.end("Invalid password"); return; }
  const expiry = String(Date.now()+8*60*60*1000);
  const secure = process.env.PUBLIC_CONTROLLER_ORIGIN?.startsWith("https:") ? "; Secure" : "";
  res.writeHead(303, {"location":"/","set-cookie":cookieName+"="+expiry+"."+signature(expiry)+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800"+secure});
  res.end();
}
