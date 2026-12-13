import { describe, expect, it } from 'vitest';
import config from '../next.config.mjs';

describe('production security headers', () => {
  it('enforces structural CSP and HSTS while reporting a stricter CSP and retaining scanner permissions', async () => {
    const previous = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      const rules = await config.headers();
      const all = rules.find((rule) => rule.source === '/:path*').headers;
      expect(all).toContainEqual({ key: 'Strict-Transport-Security', value: 'max-age=31536000' });
      const csp = all.find((header) => header.key === 'Content-Security-Policy-Report-Only').value;
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(all.find((header) => header.key === 'Content-Security-Policy').value).toContain("object-src 'none'");
      expect(all.find((header) => header.key === 'Content-Security-Policy').value).toContain("frame-ancestors 'none'");
      expect(all.find((header) => header.key === 'Content-Security-Policy').value).toContain("form-action 'self'");
      expect(rules.find((rule) => rule.source === '/campus/events/:id/check-in').headers[0].value).toContain('camera=(self)');
    } finally { process.env.NODE_ENV = previous; }
  });
});
