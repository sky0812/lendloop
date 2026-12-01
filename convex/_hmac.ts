const encoder = new TextEncoder();

async function key(secret: string): Promise<CryptoKey> {
  const raw = encoder.encode(secret);
  return await crypto.subtle.importKey(
    "raw",
    raw as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

function fromHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) throw new Error("bad hex length");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

export async function sign(body: string, secret: string, timestamp: string): Promise<string> {
  const k = await key(secret);
  const data = encoder.encode(`${timestamp}.${body}`);
  const sig = await crypto.subtle.sign("HMAC", k, data as BufferSource);
  return toHex(sig);
}

export async function verify(opts: {
  body: string;
  signature: string | null;
  timestamp: string | null;
  secret: string;
  toleranceSeconds?: number;
  now?: number;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const { body, signature, timestamp, secret } = opts;
  const tolerance = opts.toleranceSeconds ?? 300;
  const nowSec = Math.floor((opts.now ?? Date.now()) / 1000);
  if (!signature || !timestamp) return { ok: false, reason: "missing signature or timestamp" };
  const ts = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(ts)) return { ok: false, reason: "bad timestamp" };
  if (Math.abs(nowSec - ts) > tolerance) return { ok: false, reason: "timestamp outside tolerance" };
  const k = await key(secret);
  try {
    const provided = fromHex(signature);
    const data = encoder.encode(`${timestamp}.${body}`);
    const ok = await crypto.subtle.verify("HMAC", k, provided as BufferSource, data as BufferSource);
    return ok ? { ok: true } : { ok: false, reason: "signature mismatch" };
  } catch {
    return { ok: false, reason: "bad signature encoding" };
  }
}
