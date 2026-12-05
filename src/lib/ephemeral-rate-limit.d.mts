export function createEphemeralRateLimiter(maxEntries?: number): (input: {
  key: string;
  limit: number;
  windowSeconds: number;
  now?: number;
}) => { allowed: boolean; retryAfterSeconds: number };
