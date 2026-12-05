import { createHash } from "node:crypto";

export function createEphemeralRateLimiter(maxEntries = 2000) {
  const buckets = new Map();

  return function consume({ key, limit, windowSeconds, now = Date.now() }) {
    const hashedKey = createHash("sha256").update(key).digest("hex");
    const windowMs = Math.max(1, windowSeconds) * 1000;
    const current = buckets.get(hashedKey);

    if (!current || current.resetAt <= now) {
      buckets.set(hashedKey, { count: 1, resetAt: now + windowMs });
      pruneExpiredBuckets(buckets, now, maxEntries);
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (current.count >= limit) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
    }

    current.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  };
}

function pruneExpiredBuckets(buckets, now, maxEntries) {
  if (buckets.size <= maxEntries) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now || buckets.size > maxEntries) buckets.delete(key);
  }
}
