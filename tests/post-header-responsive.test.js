import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('post header responsive layout', () => {
  it('gives the author room on phones and allows status badges and controls to wrap', () => {
    const source = readFileSync('components/posts/PostCard.js', 'utf8');
    expect(source).toContain('flex flex-col items-start gap-3 sm:flex-row sm:justify-between');
    expect(source).toContain('w-full sm:w-auto sm:flex-1 [&_time]:whitespace-nowrap');
    expect(source).toContain('flex max-w-full flex-wrap items-center gap-1.5');
    expect(source).toContain('{post.is_official ? <OfficialBadge /> : null}');
    expect(source).toContain('{post.pinned ? <Badge tone="accent">Pinned</Badge> : null}');
    expect(source).toContain('{canModerate ? (');
  });
});
