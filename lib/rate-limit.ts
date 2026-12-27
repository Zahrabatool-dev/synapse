/**
 * Simple per-user, in-memory rate limiter for the AI routes.
 *
 * Why in-memory: it needs no extra infrastructure and stops the common abuse
 * case (one account scripting hundreds of AI calls). Limitation: on
 * serverless hosting each instance has its own memory, so the effective
 * limit is per instance, not global. If Synapse grows, move this to a
 * shared store (for example a Postgres table or Upstash Redis) so the
 * limit is enforced across all instances.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    // Keep memory bounded: drop expired buckets when the map gets large.
    if (buckets.size >= MAX_BUCKETS) {
      for (const [k, v] of buckets) {
        if (now >= v.resetAt) buckets.delete(k);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
