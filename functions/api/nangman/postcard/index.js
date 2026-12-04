// POST /api/nangman/postcard — 재생형 엽서 만들기 (docs/nangman-postcard-share.md §3.1)
import {
  CANVAS, LIMITS, TTL_MS, LONG_TTL_MS, longQuota, longTermEnabled, error, json, randomToken, sha256Hex, keys,
  validateMeta, jpegSize, readLimitedForm, ensureSchema, hasBindings,
  reserve, refusalReason, sweepExpired, parseOpensAt,
 } from "../../../../lib/nangman-postcard.js";
import { stampAccount } from "../../../../lib/nangman-stamps.js";

export async function onRequestGet({ request, env }) {
  if (!hasBindings(env)) return error(503, "unavailable");
  if (!longTermEnabled(env)) return json({ enabled: false });
  const account = await stampAccount(request);
  if (!account?.hash) return error(400, "long_account");
  await ensureSchema(env.DB);
  return json({ enabled: true, ...await longQuota(env.DB, account.hash, Date.now()) });
}

export async function onRequestPost({ request, env }) {
  if (!hasBindings(env)) return error(503, "unavailable");

  // Hard cap on the whole body, also without Content-Length (chunked).
  const read = await readLimitedForm(request, LIMITS.requestBytes);
  if (read.code) return error(read.code === "too_large" ? 413 : 400, read.code);
  const form = read.form;

  const metaText = form.get("meta");
  const background = form.get("background");
  if (typeof metaText !== "string" || !background || typeof background === "string") {
    return error(400, "invalid");
  }
  if (new TextEncoder().encode(metaText).length > LIMITS.metaBytes) return error(413, "too_large");
  if (background.size > LIMITS.backgroundBytes) return error(413, "too_large");

  let parsed;
  try {
    parsed = JSON.parse(metaText);
  } catch {
    return error(400, "invalid");
  }
  const result = validateMeta(parsed);
  if (!result.ok) return error(result.code === "too_large" ? 413 : 400, result.code);
  if (parsed.longTerm !== undefined && typeof parsed.longTerm !== "boolean") return error(400, "invalid");
  const longTerm = parsed.longTerm === true;
  let longAccount = null;
  if (longTerm) {
    if (!longTermEnabled(env)) return error(503, "long_unavailable");
    const account = await stampAccount(request);
    if (!account?.hash) return error(400, "long_account");
    longAccount = account.hash;
  }
  // An issued stamp's artwork is already baked into the uploaded background.
  // Keep only a catalog-safe identifier, never arbitrary user HTML or paths.
  const stamp = parsed.stamp == null ? null : parsed.stamp;
  if (stamp !== null && (typeof stamp !== "string" || !/^stamp-(0[1-9]|[12][0-9]|3[0-2])$/.test(stamp))) {
    return error(400, "invalid");
  }

  // Special stamp: sealed until opensAt (1 hour .. 1 year). Kept in D1 only,
  // never in the served meta, so a sealed postcard reveals nothing early.
  const opensAt = parseOpensAt(parsed.opensAt);
  if (opensAt?.error) return error(400, opensAt.error);

  // Structurally valid JPEG of exactly the postcard size.
  const backgroundBytes = new Uint8Array(await background.arrayBuffer());
  const size = jpegSize(backgroundBytes);
  if (!size || size.width !== CANVAS.width || size.height !== CANVAS.height) return error(400, "invalid");

  await ensureSchema(env.DB);
  const now = Date.now();
  // Delete expired content as we go (the R2 lifecycle rule is the backstop).
  await sweepExpired(env, now).catch(() => 0);

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = (await sha256Hex(`nangman-postcard:${ip}`)).slice(0, 32);
  const metaJson = JSON.stringify({ ...result.value, ...(stamp ? { stamp } : {}) });
  const token = randomToken(16);
  const manageToken = randomToken(32);
  const idHash = await sha256Hex(token);
  const row = {
    idHash,
    manageHash: await sha256Hex(manageToken),
    ipHash,
    bytes: new TextEncoder().encode(metaJson).length + backgroundBytes.length,
    opensAt,
    longAccount,
    // Viewable for TTL from the moment it opens.
    expiresAt: (opensAt ?? now) + (longTerm ? LONG_TTL_MS : TTL_MS),
  };

  // Rate limit + global caps checked and reserved in one atomic statement.
  // Stamps are artwork only. Free sending still uses the same atomic IP/storage caps.
  const reserved = await reserve(env, row, now);
  if (!reserved) {
    if (longTerm && (await longQuota(env.DB, longAccount, now)).remaining === 0) return error(409, "long_limit");
    const reason = await refusalReason(env, ipHash, now);
    return error(reason === "rate_limited" ? 429 : 507, reason);
  }

  const k = keys(idHash, opensAt != null, longTerm);
  try {
    await env.AUDIO.put(k.meta, metaJson, { httpMetadata: { contentType: "application/json" } });
    await env.AUDIO.put(k.background, backgroundBytes, { httpMetadata: { contentType: "image/jpeg" } });
  } catch {
    // No orphans: remove whatever was written and release the reservation.
    await env.AUDIO.delete([k.meta, k.background]).catch(() => {});
    await env.DB.prepare("DELETE FROM nangman_postcards WHERE id_hash = ?1").bind(idHash).run().catch(() => {});
    return error(503, "unavailable");
  }

  const origin = new URL(request.url).origin;
  return json(
    {
      token,
      manageToken,
      url: `${origin}/nangman/postcard/?p=${token}`,
      expiresAt: new Date(row.expiresAt).toISOString(),
      longTerm,
      ...(opensAt != null ? { opensAt: new Date(opensAt).toISOString() } : {}),
    },
    201
  );
}
