/**
 * Minimal in-memory rate limiter for public, unauthenticated routes.
 *
 * This is intentionally simple: it's a per-instance sliding window keyed by
 * client IP, sufficient to stop naive scripted abuse on a single-instance
 * deployment or during a portfolio demo. It does NOT provide durable,
 * cross-instance rate limiting — on a multi-region/multi-instance Vercel
 * deployment each instance keeps its own counters. For real production
 * traffic, swap this for a shared store (Upstash Redis, Vercel KV, etc.);
 * the call site (`checkRateLimit`) would not need to change.
 */

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function checkRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000) };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) return forwardedFor.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}
