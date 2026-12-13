import { describe, expect, it, vi } from 'vitest';
import { getCampusFeed } from '@/lib/data/feed';
import { getCampusFeedWithFollowState } from '@/lib/data/home-feed';

vi.mock('@/lib/data/feed', () => ({ getCampusFeed: vi.fn() }));

describe('home follow enrichment', () => {
  it('starts after the feed but before an independent rail read finishes', async () => {
    let finishRail;
    const rail = new Promise((resolve) => { finishRail = resolve; });
    const item = { post: { author_id: 'author' } };
    vi.mocked(getCampusFeed).mockResolvedValueOnce({ items: [item], unavailable: false });
    const inQuery = vi.fn().mockResolvedValue({ data: [{ followed_id: 'author' }], error: null });
    const supabase = { from: vi.fn(() => ({ select: () => ({ eq: () => ({ in: inQuery }) }) })) };
    const page = getCampusFeedWithFollowState(supabase, { currentProfileId: 'viewer' });
    const combined = Promise.all([page, rail]);
    await page;
    expect(inQuery).toHaveBeenCalledWith('followed_id', ['author']);
    expect(item.post.following_by_me).toBe(true);
    finishRail(null);
    await combined;
  });
  it('keeps follow state unknown on read error', async () => {
    const item = { post: { author_id: 'author' } };
    vi.mocked(getCampusFeed).mockResolvedValueOnce({ items: [item], unavailable: false });
    const supabase = { from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: null, error: {} }) }) }) }) };
    await getCampusFeedWithFollowState(supabase, { currentProfileId: 'viewer' });
    expect(item.post.following_by_me).toBeNull();
  });
});
