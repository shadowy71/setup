import { describe, expect, it, vi } from 'vitest';
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const mocks = vi.hoisted(() => ({ user: vi.fn(), client: vi.fn(), can: vi.fn(), superAdmin: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getActiveUser: mocks.user }));
vi.mock('@/lib/supabase/server', () => ({ getServerClient: mocks.client }));
vi.mock('@/lib/permissions/authorization', () => ({ toActor: (u) => u, can: mocks.can, isAdmin: () => false, isSuperAdmin: mocks.superAdmin }));
const { setRolePermission } = await import('@/lib/actions/admin');
const form = (role = 'student', permission = 'create_posts', granted = 'false') => { const f = new FormData(); f.set('role', role); f.set('permission', permission); f.set('granted', granted); return f; };
describe('role permission action', () => {
  it('rejects non super admins before accessing the database', async () => {
    mocks.user.mockResolvedValue({}); mocks.superAdmin.mockReturnValue(false); mocks.client.mockClear();
    expect((await setRolePermission(form())).ok).toBe(false); expect(mocks.client).not.toHaveBeenCalled();
  });
  it('calls the guarded RPC for a valid super admin request', async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    mocks.user.mockResolvedValue({}); mocks.superAdmin.mockReturnValue(true); mocks.can.mockReturnValue(true); mocks.client.mockResolvedValue({ rpc });
    expect((await setRolePermission(form())).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('admin_set_role_permission', { p_role: 'student', p_permission: 'create_posts', p_granted: false });
  });
  it('rejects protected roles before touching the database', async () => {
    mocks.user.mockResolvedValue({}); mocks.superAdmin.mockReturnValue(true); mocks.can.mockReturnValue(true); mocks.client.mockClear();
    expect((await setRolePermission(form('visitor'))).ok).toBe(false); expect(mocks.client).not.toHaveBeenCalled();
  });
});
