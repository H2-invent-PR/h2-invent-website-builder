// Zustellung per Webhook: JSON-POST an eine URL aus der Umgebung, signiert mit HMAC-SHA256.
// Empfänger prüfen: HMAC(secret, `${timestamp}.${body}`) == X-Form-Signature (sha256=<hex>), Zeitstempel nicht älter als
// 5 Minuten; X-Form-Reference ist eindeutig und eignet sich zum Erkennen von Wiederholungen.
import crypto from "node:crypto";

/**
 * @param {{ url: string, secret: string, timeoutMs: number }} target
 * @param {object} payload
 * @param {typeof fetch} fetchFn
 * @param {() => number} [now]
 */
export async function sendWebhook(target, payload, fetchFn, now = Date.now) {
  const body = JSON.stringify(payload);
  const ts = String(Math.floor(now() / 1000));
  const sig = crypto.createHmac("sha256", target.secret).update(`${ts}.${body}`).digest("hex");
  const p = /** @type {any} */ (payload);
  const headers = {
    "content-type": "application/json",
    "user-agent": "h2-invent-form-service",
    "x-form-id": String(p.form ?? ""),
    "x-form-reference": String(p.reference ?? ""),
    "x-form-timestamp": ts,
    "x-form-signature": `sha256=${sig}`,
  };
  let last = "";
  // Ein zweiter Versuch bei Netzwerkfehlern oder 5xx; 4xx gelten als endgültig
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchFn(target.url, {
        method: "POST",
        headers,
        body,
        redirect: "error",
        signal: AbortSignal.timeout(target.timeoutMs),
      });
      if (res.ok) return { status: res.status };
      last = `HTTP ${res.status}`;
      if (res.status < 500) break;
    } catch (e) {
      last = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(`Webhook: ${last}`);
}

/**
 * Signatur prüfen (Beispiel für Empfänger, auch für Tests).
 * @param {string} secret @param {string} timestamp @param {string} body @param {string} signature
 */
export function verifySignature(secret, timestamp, body, signature) {
  const expected = `sha256=${crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex")}`;
  return expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
