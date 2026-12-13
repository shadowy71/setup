import { describe, expect, it, vi } from 'vitest';
import { consumeRateLimit, enforceRateLimit } from '@/lib/ratelimit';

describe('rate limit failure handling', () => {
  it('never shares an anonymous bucket or invokes RPC without identity', async () => {
    const rpc = vi.fn();
    expect(await consumeRateLimit({ rpc }, 'search_query', null)).toMatchObject({ allowed: false, degraded: true });
    expect(rpc).not.toHaveBeenCalled();
    await expect(enforceRateLimit({ rpc }, 'search_query')).rejects.toMatchObject({ status: 503 });
  });
  it('logs missing clients and always fails closed', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await consumeRateLimit(null, 'search_query', 'user-1')).toMatchObject({ allowed: false, degraded: true });
    expect(await consumeRateLimit(null, 'search_query', 'user-1', { failClosed: false })).toMatchObject({ allowed: false, degraded: true });
    expect(await consumeRateLimit(null, 'search_query', 'user-1', { failClosed: true })).toMatchObject({ allowed: false, degraded: true });
    expect(warning).toHaveBeenCalled();
    warning.mockRestore();
  });
  it('preserves authenticated keys and handles backend errors according to policy', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { allowed: true, remaining: 3 }, error: null });
    expect(await consumeRateLimit({ rpc }, 'search_query', 'user-1')).toMatchObject({ allowed: true, remaining: 3 });
    expect(rpc.mock.calls[0][1].p_key).toBe('user-1');
    rpc.mockRejectedValueOnce(new Error('offline'));
    await expect(enforceRateLimit({ rpc }, 'admin_action', 'user-1')).rejects.toMatchObject({ status: 503 });
    rpc.mockResolvedValue({ data: null, error: { message: 'unavailable' } });
    expect(await consumeRateLimit({ rpc }, 'search_query', 'user-1', { failClosed: true })).toMatchObject({ allowed: false, degraded: true });
  });
});
