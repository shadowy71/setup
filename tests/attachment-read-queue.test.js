import { describe, expect, it, vi } from 'vitest';
import { scheduleAttachmentRead } from '@/lib/media/attachment-read-queue';

const tick = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); };

describe('near-viewport attachment reads', () => {
  it('limits concurrent reads, cancels queued work, and continues after rejection', async () => {
    const finish = [];
    const read = vi.fn(() => new Promise((resolve, reject) => { finish.push({ resolve, reject }); }));
    const cancels = Array.from({ length: 7 }, () => scheduleAttachmentRead(read));
    await tick();
    expect(read).toHaveBeenCalledTimes(4);
    cancels[4]();
    finish[0].reject(new Error('unavailable'));
    await tick();
    expect(read).toHaveBeenCalledTimes(5);
    finish[1].resolve();
    await tick();
    expect(read).toHaveBeenCalledTimes(6);
    for (const item of finish) item.resolve();
    await tick();
    expect(read).toHaveBeenCalledTimes(6);
  });
});
