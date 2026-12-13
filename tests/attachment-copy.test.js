import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('attachment-related product copy', () => {
  it('does not claim the platform or attachment-enabled pages are text-only', () => {
    const files = [
      'app/(shell)/(public)/campus/events/[id]/page.js',
      'app/(shell)/(app)/gigs/new/page.js',
      'app/(shell)/(app)/admin/page.js',
      'app/rules/page.js',
      'app/login/page.js',
      'app/legal/page.js',
      'app/layout.js',
      'lib/guide/content.js',
    ];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/\btext[- ]first\b|\btext[- ]only\b|\bno (?:uploaded )?(?:artwork|attachments|uploads|file or image uploads)\b|\bno image feed\b/i);
    }
  });
});
