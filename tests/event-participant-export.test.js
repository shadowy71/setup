import { beforeEach, describe, expect, it, vi } from 'vitest';
import { participantCsv } from '@/lib/events/participant-csv';
const mock = vi.hoisted(() => ({ getServerClient: vi.fn(), rpc: vi.fn(), getUser: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ getServerClient: mock.getServerClient }));
import { POST } from '@/app/api/events/[id]/participants/export/route';
const id = 'efab1235-0000-4000-b000-000000000001';
const req = (origin = 'https://example.com') => new Request('https://example.com/export', { method: 'POST', headers: { origin, host: 'example.com' } });
const params = { params: Promise.resolve({ id }) };
beforeEach(() => { vi.clearAllMocks(); mock.getServerClient.mockResolvedValue({ auth: { getUser: mock.getUser }, rpc: mock.rpc }); mock.getUser.mockResolvedValue({ data: { user: { id: 'user' } } }); mock.rpc.mockResolvedValue({ data: [{ name: '=1+1' }], error: null }); });
describe('participant CSV export', () => {
  it('escapes quotes, line breaks and spreadsheet formulas', () => {
    const csv = participantCsv([{ name: '  =1+1', note: '"hello",\nworld', college: '\t@danger' }]);
    expect(csv).toContain('"\'  =1+1"'); expect(csv).toContain('"\'\t@danger"'); expect(csv).toContain('""hello"",\nworld');
  });
  it('rejects cross-origin and unauthenticated requests', async () => {
    expect((await POST(req('https://evil.example'), params)).status).toBe(403); expect(mock.rpc).not.toHaveBeenCalled();
    mock.getUser.mockResolvedValueOnce({ data: { user: null } }); expect((await POST(req(), params)).status).toBe(401);
  });
  it('requires the database authorization and returns a private attachment', async () => {
    mock.rpc.mockResolvedValueOnce({ error: { code: '42501' } }); expect((await POST(req(), params)).status).toBe(403);
    const response = await POST(req(), params); expect(response.status).toBe(200); expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('content-disposition')).toContain(id); expect(await response.text()).toContain("'=1+1");
  });
  it('fails closed if the RPC fails or the migration is missing', async () => {
    mock.rpc.mockResolvedValueOnce({ error: { code: 'PGRST202' } }); expect((await POST(req(), params)).status).toBe(503);
  });
});
