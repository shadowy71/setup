import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import nextConfig from '../next.config.mjs';

describe('event check-in camera policy', () => {
  it('denies camera by default and allows it only for the same-origin check-in page', async () => {
    const rules = await nextConfig.headers();
    const policy = (source) => rules.find((rule) => rule.source === source)?.headers.find((header) => header.key === 'Permissions-Policy')?.value;
    expect(policy('/:path*')).toBe('camera=(), microphone=(), geolocation=()');
    expect(policy('/campus/events/:id/check-in')).toBe('camera=(self), microphone=(), geolocation=()');
    expect(rules.findIndex((rule) => rule.source === '/campus/events/:id/check-in')).toBeGreaterThan(rules.findIndex((rule) => rule.source === '/:path*'));
  });
  it('uses document navigations into check-in so the camera policy takes effect', () => {
    for (const file of ['app/(shell)/(app)/campus/events/[id]/dashboard/page.js', 'app/(shell)/(public)/campus/events/[id]/page.js']) {
      const source = readFileSync(file, 'utf8');
      expect(source).toMatch(/<a[^>]+href=\{`\/campus\/events\/\$\{id\}\/check-in`\}[^>]*>Check in tickets<\/a>/);
      expect(source).not.toMatch(/<Link[^>]+check-in/);
    }
  });
});
