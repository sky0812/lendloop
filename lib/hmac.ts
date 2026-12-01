import { createHmac, timingSafeEqual } from "node:crypto";

export type SignedPayload = {
  body: string;
  signature: string;
  timestamp: string;
};

export function signPayload(body: string, secret: string, now: number = Date.now()): SignedPayload {
  const timestamp = Math.floor(now / 1000).toString();
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return { body, signature, timestamp };
}

export function verifyPayload(opts: {
  body: string;
  signature: string | null | undefined;
  timestamp: string | null | undefined;
  secret: string;
  toleranceSeconds?: number;
  now?: number;
}): { ok: true } | { ok: false; reason: string } {
  const { body, signature, timestamp, secret } = opts;
  const tolerance = opts.toleranceSeconds ?? 300;
  const now = Math.floor((opts.now ?? Date.now()) / 1000);
  if (!signature || !timestamp) return { ok: false, reason: "missing signature or timestamp" };
  const ts = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(ts)) return { ok: false, reason: "bad timestamp" };
  if (Math.abs(now - ts) > tolerance) return { ok: false, reason: "timestamp outside tolerance" };
  const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  if (a.length !== b.length) return { ok: false, reason: "length mismatch" };
  if (!timingSafeEqual(a, b)) return { ok: false, reason: "signature mismatch" };
  return { ok: true };
}
