import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (name) => readFileSync(name, 'utf8');

describe('Home feed layout safeguards', () => {
  it('does not skip painting loaded feed cards when they leave the viewport', () => {
    const css = read('app/styles/home.css');
    expect(css).not.toMatch(/\.stream-slot[^{}]*\{[^}]*content-visibility\s*:\s*auto/s);
  });
  it('reserves a thumbnail frame before lazy image decoding', () => {
    const media = read('components/posts/PostAttachments.js');
    expect(media).toContain('aspect-[4/3]');
    expect(media).toContain('decoding="async"');
    expect(media).toContain('initialAttachments');
  });
  it('does not add a backdrop filter to each Home stream card', () => {
    const css = read('app/styles/home-dashboard.css');
    expect(css).toMatch(/\.home-stage \.stream-card\s*\{[^}]*backdrop-filter: none;/);
  });
  it('keeps the composer stable during scroll instead of moving the feed', () => {
    const composer = read('components/home/HomeComposer.js');
    expect(composer).not.toContain("addEventListener('scroll'");
    expect(composer).not.toContain('data-scroll-hidden');
  });
});
