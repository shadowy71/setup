import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ user: vi.fn(), client: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn) => fn }));
vi.mock('@/lib/auth/session', () => ({ getActiveUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ getServerClient: mocks.client }));
import { publishEventSubmission, rejectEventSubmission } from '@/lib/actions/campus';
const id = '87000000-0000-4000-b000-000000000001';
const form = () => { const data = new FormData(); data.set('id', id); return data; };
beforeEach(() => { vi.clearAllMocks(); });
describe('event submission review actions', () => {
  it.each([publishEventSubmission, rejectEventSubmission])('denies ordinary event staff before database access', async (action) => {
    mocks.user.mockResolvedValue({ profile: { id }, roles: ['admin'], permissions: ['manage_events'] });
    expect((await action(form())).ok).toBe(false);
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it.each([publishEventSubmission, rejectEventSubmission])('allows Super Admins through the action and does not report empty updates as success', async (action) => {
    mocks.user.mockResolvedValue({ profile: { id }, roles: ['super_admin'] });
    const query = { update: vi.fn(), eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn() };
    query.update.mockReturnValue(query); query.eq.mockReturnValue(query); query.select.mockReturnValue(query);
    query.maybeSingle.mockResolvedValueOnce({ data: { id }, error: null }).mockResolvedValueOnce({ data: null, error: null });
    mocks.client.mockResolvedValue({ from: () => query });
    expect((await action(form())).ok).toBe(true);
    expect((await action(form())).ok).toBe(false);
  });
});
