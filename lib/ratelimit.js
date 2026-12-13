/**
 * Rate limiting (spec §61).
 *
 * Deliberately simple and storage-light: the Postgres function
 * `public.consume_rate_limit()` keeps one row per (bucket, key) with a rolling
 * window counter. No Redis, no external service (spec §90). The function is
 * SECURITY DEFINER, so the browser cannot reset or forge counters through RLS.
 */

import 'server-only';
import { RATE_LIMITS } from '@/lib/constants';
import { errors } from '@/lib/errors';

/**
 * @param {object} supabase  user-scoped Supabase client
 * @param {keyof typeof RATE_LIMITS} bucket
 * @param {string | null} identifier Stable authenticated user ID; never a shared anonymous key.
 */
export async function consumeRateLimit(supabase, bucket, identifier = null) {
  const config = RATE_LIMITS[bucket];
  if (!config) throw new Error(`Unknown rate limit bucket: ${bucket}`);
  // Callers must establish identity at the trust boundary. Forwarded IP headers
  // are not trustworthy on every deployment; never collapse unknown clients into
  // a global bucket or silently pretend an unkeyed request was limited.
  if (typeof identifier !== 'string' || !identifier.trim()) {
    console.warn('[campus+] rate limit unavailable: missing identifier', { bucket });
    return { allowed: false, remaining: 0, retryAfterSeconds: 0, degraded: true };
  }
  const unavailable = () => ({ allowed: false, remaining: 0, retryAfterSeconds: 0, degraded: true });
  if (!supabase) {
    console.warn('[campus+] rate limit unavailable: missing client', { bucket });
    return unavailable();
  }

  let response;
  try {
    response = await supabase.rpc('consume_rate_limit', {
      p_bucket: bucket,
      p_key: identifier,
      p_limit: config.limit,
      p_window_seconds: config.windowSeconds,
    });
  } catch {
    console.warn('[campus+] rate limit unavailable: RPC failed', { bucket });
    return unavailable();
  }
  const { data, error } = response || {};

  if (error || typeof data?.allowed !== 'boolean') {
    // Log degraded operation and respect the caller's availability policy.
    console.warn('[campus+] rate limit unavailable:', error?.message || 'invalid response', { bucket });
    return unavailable();
  }

  return {
    allowed: data?.allowed !== false,
    remaining: Number(data?.remaining ?? 0),
    retryAfterSeconds: Number(data?.retry_after_seconds ?? 0),
    limit: config.limit,
  };
}

/** Throws a friendly 429 when the bucket is exhausted. */
export async function enforceRateLimit(supabase, bucket, identifier = null) {
  const result = await consumeRateLimit(supabase, bucket, identifier);
  if (result.degraded && !result.allowed) throw errors.configuration('Rate limiting is temporarily unavailable. Please try again later.');
  if (!result.allowed) {
    const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
    throw errors.rateLimited(
      `You have reached the limit for ${RATE_LIMITS[bucket]?.label || 'this action'}. Try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      { retryAfterSeconds: result.retryAfterSeconds },
    );
  }
  return result;
}

/** Human-readable summary for the settings/admin screens. */
export function rateLimitSummary() {
  return Object.entries(RATE_LIMITS).map(([bucket, config]) => ({
    bucket,
    limit: config.limit,
    windowSeconds: config.windowSeconds,
    label: config.label,
  }));
}
