import { describe, expect, it, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({ membership: vi.fn(), members: vi.fn(), chat: vi.fn(), posts: vi.fn(), requests: vi.fn() }));
vi.mock('@/lib/data/campus', () => ({ getCommunityMembership: mocks.membership, listCommunityMembers: mocks.members, getCommunityChatConversation: mocks.chat, listJoinRequests: mocks.requests }));
vi.mock('@/lib/data/feed', () => ({ getCommunityPosts: mocks.posts }));
import { loadCommunityPageData } from '@/lib/data/community-page';

function deferred() { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; }
beforeEach(() => { vi.resetAllMocks(); });
describe('community detail data dependencies', () => {
  it('starts independent reads together while join requests wait for authorization', async () => {
    const member = deferred(), others = deferred();
    mocks.membership.mockReturnValue(member.promise); mocks.members.mockReturnValue(others.promise);
    mocks.chat.mockReturnValue(others.promise); mocks.posts.mockReturnValue(others.promise); mocks.requests.mockResolvedValue(['request']);
    const result = loadCommunityPageData({}, { id: 'space', created_by: 'other' }, 'user', false);
    expect(mocks.membership).toHaveBeenCalledOnce(); expect(mocks.members).toHaveBeenCalledOnce();
    expect(mocks.chat).toHaveBeenCalledOnce(); expect(mocks.posts).toHaveBeenCalledOnce(); expect(mocks.requests).not.toHaveBeenCalled();
    member.resolve({ role: 'moderator', status: 'active' });
    await Promise.resolve();
    expect(mocks.requests).toHaveBeenCalledOnce();
    others.resolve([]);
    expect((await result).requests).toEqual(['request']);
  });
  it('completes independent 100 ms reads in one simulated round trip', async () => {
    vi.useFakeTimers();
    try {
      const read = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 100));
      mocks.membership.mockImplementation(() => read({ role: 'member' }));
      mocks.members.mockImplementation(() => read([]));
      mocks.chat.mockImplementation(() => read(null));
      mocks.posts.mockImplementation(() => read([]));
      const result = loadCommunityPageData({}, { id: 'space', created_by: 'other' }, 'user', false);
      await vi.advanceTimersByTimeAsync(100);
      expect(await result).toMatchObject({ members: [], posts: [], requests: [] });
      expect(vi.getTimerCount()).toBe(0);
    } finally { vi.useRealTimers(); }
  });
  it('never queries join requests for an ordinary non-owner', async () => {
    mocks.membership.mockResolvedValue({ role: 'member', status: 'active' });
    mocks.members.mockResolvedValue([]); mocks.chat.mockResolvedValue(null); mocks.posts.mockResolvedValue([]);
    const result = await loadCommunityPageData({}, { id: 'space', created_by: 'other' }, 'user', false);
    expect(mocks.requests).not.toHaveBeenCalled(); expect(result.requests).toEqual([]);
  });
});
