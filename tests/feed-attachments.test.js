import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/admin', () => ({ getAdminClient: vi.fn() }));
const { getAdminClient } = await import('@/lib/supabase/admin');
const { getFeedAttachmentSummaries, attachFeedSummaries } = await import('@/lib/storage/feed-attachments');

function query(result) {
  const chain = {};
  for (const method of ['select', 'in', 'eq', 'order']) chain[method] = vi.fn(() => chain);
  chain.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return chain;
}
function setup({ checks = { a: true, b: false }, links = [], files = [] } = {}) {
  const posts = query({ data: [{ id: 'a', status: 'published' }, { id: 'b', status: 'published' }, { id: 'c', status: 'draft' }], error: null });
  const linkQuery = query({ data: links, error: null });
  const fileQuery = query({ data: files, error: null });
  const admin = { from: vi.fn((table) => table === 'post_attachment_links' ? linkQuery : fileQuery) };
  const viewer = { from: vi.fn(() => posts), rpc: vi.fn(async (_, { p_post }) => ({ data: checks[p_post], error: null })) };
  getAdminClient.mockReturnValue(admin);
  return { viewer, admin, linkQuery, fileQuery };
}
beforeEach(() => vi.resetAllMocks());

describe('feed attachment summaries', () => {
  it('only reads privileged metadata for viewer-authorized published posts and preserves ordering', async () => {
    const { viewer, linkQuery, fileQuery } = setup({
      links: [{ post_id: 'a', file_id: 'two' }, { post_id: 'a', file_id: 'one' }, { post_id: 'b', file_id: 'private' }],
      files: [{ id: 'one', resource_id: 'a', original_name: 'one' }, { id: 'two', resource_id: 'a', original_name: 'two' }, { id: 'private', resource_id: 'b' }],
    });
    const result = await getFeedAttachmentSummaries(viewer, ['a', 'b', 'c', 'a']);
    expect(viewer.rpc).toHaveBeenCalledTimes(2);
    expect(linkQuery.in).toHaveBeenCalledWith('post_id', ['a']);
    expect(fileQuery.in).toHaveBeenCalledWith('resource_id', ['a']);
    expect(result.get('a')).toEqual([{ id: 'two', original_name: 'two' }, { id: 'one', original_name: 'one' }]);
    expect(result.has('b')).toBe(false);
  });
  it('keeps fallback fetching available when authorization or storage fails', async () => {
    const { viewer, admin } = setup();
    viewer.rpc.mockResolvedValue({ data: null, error: { message: 'down' } });
    const posts = [{ id: 'a' }];
    expect(await attachFeedSummaries(viewer, posts)).toBe(posts);
    expect(admin.from).not.toHaveBeenCalled();
  });
  it('does not issue privileged reads when no posts are authorized', async () => {
    const { viewer, admin } = setup({ checks: { a: false, b: false } });
    expect((await getFeedAttachmentSummaries(viewer, ['a', 'b'])).size).toBe(0);
    expect(admin.from).not.toHaveBeenCalled();
  });
});
