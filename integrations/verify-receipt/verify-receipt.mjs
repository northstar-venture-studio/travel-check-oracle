#!/usr/bin/env node
// Travel Check Oracle — Ed25519 receipt verification helper (MIT, zero dependencies, Node >= 18.4).
// The signature covers the canonical (key-sorted) JSON of:
//   { ...resultWithoutReceipt, receipt_id: receipt.id, receipt_kid: receipt.kid, issued_at: receipt.issued_at }
//
// CLI: node verify-receipt.mjs <result.json | -> [jwks.json | https://.../.well-known/travelcheck-jwks.json]
// exit 0 = valid, 1 = invalid/unverifiable, 2 = usage/input error.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const EXPECTED_KID = "travelcheck-ed25519-2026-12";
export const DEFAULT_JWKS_URL = "https://travelcheck.northstarventurestudio.com/.well-known/travelcheck-jwks.json";

export function base64UrlToBytes(s) {
  let t = String(s).replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/=]/g, "");
  t += "=".repeat((4 - (t.length % 4)) % 4);
  return new Uint8Array(Buffer.from(t, "base64"));
}

export function canonicalize(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalize).join(",") + "]";
  const entries = [];
  for (const k of Object.keys(value).sort()) {
    const v = value[k];
    if (v === undefined) continue;
    entries.push(JSON.stringify(k) + ":" + canonicalize(v));
  }
  return "{" + entries.join(",") + "}";
}

export function canonicalSignedResult(result) {
  const { receipt, ...rest } = result;
  return canonicalize({ ...rest, receipt_id: receipt.id, receipt_kid: receipt.kid, issued_at: receipt.issued_at });
}

async function loadJwks(jwksOrUrl) {
  if (jwksOrUrl && typeof jwksOrUrl === "object") return jwksOrUrl;
  const src = String(jwksOrUrl || DEFAULT_JWKS_URL);
  if (/^https?:\/\//.test(src)) {
    const res = await fetch(src, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`JWKS HTTP ${res.status}`);
    return await res.json();
  }
  return JSON.parse(readFileSync(src, "utf8"));
}

export async function verifyReceiptWithJwks(result, jwksOrUrl, opts = {}) {
  const expectedKid = opts.expectedKid ?? EXPECTED_KID;
  try {
    const receipt = result?.receipt;
    if (!receipt?.signature || receipt.algorithm !== "Ed25519") return { valid: false, reason: "missing_receipt" };
    if (expectedKid && receipt.kid !== expectedKid) return { valid: false, reason: `unexpected_kid:${receipt.kid}`, kid: receipt.kid };
    const jwks = await loadJwks(jwksOrUrl || receipt.verify_key_url);
    const keys = Array.isArray(jwks?.keys) ? jwks.keys : [];
    const jwk = keys.find((k) => k.kid === receipt.kid) || (keys.length === 1 && !keys[0].kid ? keys[0] : null);
    if (!jwk) return { valid: false, reason: "kid_not_in_jwks", kid: receipt.kid };
    if (jwk.d) return { valid: false, reason: "jwks_contains_private_key" };
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x }, { name: "Ed25519" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "Ed25519" }, key, base64UrlToBytes(receipt.signature), new TextEncoder().encode(canonicalSignedResult(result)));
    return ok ? { valid: true, kid: receipt.kid } : { valid: false, reason: "bad_signature", kid: receipt.kid };
  } catch (err) {
    return { valid: false, reason: `verify_error:${err?.message ?? err}` };
  }
}

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [src, jwks] = process.argv.slice(2);
  if (!src) {
    console.error("usage: node verify-receipt.mjs <result.json | -> [jwks]");
    process.exit(2);
  }
  let result;
  try {
    result = JSON.parse(src === "-" ? await readStdin() : readFileSync(src, "utf8"));
  } catch (err) {
    console.error("input error:", err.message);
    process.exit(2);
  }
  const v = await verifyReceiptWithJwks(result, jwks);
  console.log(JSON.stringify(v));
  process.exit(v.valid ? 0 : 1);
}
