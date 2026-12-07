import "server-only";
import { createHmac } from "node:crypto";
import { supabaseAdminConfig, supabaseRpc } from "@/lib/supabase-server";
import { createEphemeralRateLimiter } from "@/lib/ephemeral-rate-limit.mjs";
import {
  adminSessionCookie,
  clearAdminSessionCookie,
  isIsoDateTime,
  isSameOrigin,
  isUuid,
  privateJson,
  readAdminSession,
  readJsonBody,
  safeErrorTag,
} from "@/lib/request-guards.mjs";

const developmentRateLimit = createEphemeralRateLimiter();

export {
  adminSessionCookie,
  clearAdminSessionCookie,
  isIsoDateTime,
  isSameOrigin,
  isUuid,
  privateJson,
  readAdminSession,
  readJsonBody,
  safeErrorTag,
};

export async function rateLimitResponse(request: Request, bucket: string, limit: number, windowSeconds: number, subjectExtra = ""): Promise<Response | null> {
  try {
    const { serviceKey } = supabaseAdminConfig();
    // Vercel overwrites x-forwarded-for with the connecting client's public IP.
    const address = request.headers.get("x-vercel-forwarded-for")
      ?? request.headers.get("x-forwarded-for")
      ?? request.headers.get("x-real-ip")
      ?? "local-development";
    const subjectHash = createHmac("sha256", serviceKey).update(`${address.trim()}|${subjectExtra}`).digest("hex");
    const result = await supabaseRpc<{ allowed: boolean; retry_after_seconds: number }[]>("consume_api_rate_limit", {
      p_subject_hash: subjectHash, p_bucket: bucket, p_limit: limit, p_window_seconds: windowSeconds,
    });
    const entry = Array.isArray(result) ? result[0] : undefined;
    if (!entry) throw new Error("Rate limit database function returned no result");
    if (entry.allowed) return null;
    const retryAfter = Math.max(1, Math.min(3600, Number(entry.retry_after_seconds) || windowSeconds));
    return Response.json({ error: "Too many requests. Please try again later." }, {
      status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" },
    });
  } catch {
    if (process.env.NODE_ENV !== "production") {
      const address = request.headers.get("x-vercel-forwarded-for")
        ?? request.headers.get("x-forwarded-for")
        ?? request.headers.get("x-real-ip")
        ?? "local-development";
      const result = developmentRateLimit({
        key: `${bucket}|${address.trim()}|${subjectExtra}`,
        limit,
        windowSeconds,
      });
      if (result.allowed) return null;
      return Response.json({ error: "Too many requests. Please try again later." }, {
        status: 429, headers: { "Retry-After": String(result.retryAfterSeconds), "Cache-Control": "no-store" },
      });
    }
    // Fail closed so a database outage does not silently disable throttling.
    return Response.json({ error: "Security controls are temporarily unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
