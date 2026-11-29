import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ user: vi.fn(), client: vi.fn(), revalidate: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/lib/auth/session', () => ({ getActiveUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ getServerClient: mocks.client }));
import { searchEventPermissionUsers, setEventPermissionById } from '@/lib/actions/event-access';
const event = '87000000-0000-4000-b000-000000000001';
const person = '87000000-0000-4000-a000-000000000002';
let rpc;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.user.mockResolvedValue({ profile: { id: person } });
  rpc = vi.fn().mockResolvedValue({ data: [], error: null });
  mocks.client.mockResolvedValue({ rpc });
});
describe('event team picker actions', () => {
  it('rejects short and wildcard searches before contacting the database', async () => {
    expect((await searchEventPermissionUsers(event, 'ab')).ok).toBe(false);
    expect((await searchEventPermissionUsers(event, 'a%bc')).ok).toBe(false);
    expect(mocks.client).not.toHaveBeenCalled();
  });
  it('uses the scoped search RPC and returns public identities only', async () => {
    rpc.mockResolvedValue({ data: [{ id: person, username: 'someone', display_name: 'Someone' }], error: null });
    const result = await searchEventPermissionUsers(event, 'Some');
    expect(result.users).toEqual([{ id: person, username: 'someone', display_name: 'Someone' }]);
    expect(rpc).toHaveBeenCalledWith('search_event_permission_users', { p_event: event, p_query: 'some' });
  });
  it('uses the selected immutable profile id, rejects bad keys and propagates database denial', async () => {
    expect((await setEventPermissionById(event, person, 'unknown', true)).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValueOnce({ error: { code: '42501' } });
    expect((await setEventPermissionById(event, person, 'edit_event', true)).ok).toBe(false);
    expect(rpc).toHaveBeenCalledWith('set_event_permission_by_id', { p_event: event, p_user: person, p_permission: 'edit_event', p_grant: true });
  });
  it('requires authentication', async () => {
    mocks.user.mockResolvedValue(null);
    expect((await searchEventPermissionUsers(event, 'picker')).ok).toBe(false);
    expect((await setEventPermissionById(event, person, 'edit_event', true)).ok).toBe(false);
    expect(mocks.client).not.toHaveBeenCalled();
  });
});
