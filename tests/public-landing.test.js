import { describe, expect, it, vi } from 'vitest';

vi.mock('@/public/brand/campus-mark.webp', () => ({ default: { src: '/test-campus-mark.webp' } }));
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import PlatformPage from '@/components/public-landing/PlatformPage';
import { ScrubText } from '@/components/public-landing/components/ScrubText';
import { ROUTES, IMG } from '@/components/public-landing/data';
import fs from 'node:fs';

describe('public landing', () => {
  it('server-renders the showcase and an honest independence notice', () => {
    const html = renderToStaticMarkup(React.createElement(PlatformPage));
    expect(html).toContain('Your');
    expect(html).toContain('campus.');
    expect(html).toContain('not an official service');
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/timetable"');
    expect(html).toContain('brand-mark-img');
    expect(html).toContain('campus-mark');
  });
  it('animates whole words without losing text or creating a node per character', () => {
    const html = renderToStaticMarkup(React.createElement(ScrubText, null, 'Your campus is here'));
    expect((html.match(/class="scrub-g"/g) || []).length).toBe(4);
    expect(html).toContain('campus');
  });
  it('keeps app and legal links on the current origin and ships fallback imagery', () => {
    expect(ROUTES.app).toBe('/login');
    expect(ROUTES.privacy).toBe('/legal#privacy');
    for (const image of Object.values(IMG)) expect(fs.existsSync(`public${image.fallback}`)).toBe(true);
  });
  it('scopes the generated design to the landing page', () => {
    const css = fs.readFileSync('app/styles/public-landing.generated.css', 'utf8');
    expect(css).toContain('[data-platform] .display');
    expect(css).toContain('@keyframes landing-');
    const atmosphere = fs.readFileSync('app/styles/public-landing-atmosphere.css', 'utf8');
    expect(atmosphere).toContain('body:has([data-platform]) .background-beams');
  });
});

describe('landing theme integration', () => {
  it('retains the showcase structure, links and interactions while using app theme tokens', () => {
    const html = renderToStaticMarkup(React.createElement(PlatformPage));
    for (const id of ['top', 'how', 'academic', 'community', 'marketplace', 'utilities', 'start']) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/timetable"');
    const css = fs.readFileSync('app/styles/public-landing-atmosphere.css', 'utf8');
    expect(css).toContain(":root[data-landing-theme='light'] [data-platform]");
    expect(css).toContain(":root[data-landing-theme='dark'] [data-platform]");
    expect(css).toContain('--color-app-accent: #92c3ea');
    expect(css).toContain('--font-display: var(--font-body)');
    expect(css).toContain(":root[data-landing-theme='light'] [data-platform] [data-nav-dark]");
    expect(css).toContain('--color-ink: #e2dacc');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none !important/);
  });
});


describe('hero screenshot reliability', () => {
  it('renders the local priority image visibly before hydration', () => {
    const html = renderToStaticMarkup(React.createElement(PlatformPage));
    const image = html.match(/<img[^>]*src="\/landing\/shots\/home-dark-720\.webp"[^>]*>/)?.[0];
    expect(image).toBeTruthy();
    expect(image).not.toContain('opacity-0');
    expect(image).toContain('loading="eager"');
    expect(fs.existsSync('public/landing/shots/home-dark-720.webp')).toBe(true);
    expect(fs.existsSync('public/landing/shots/home-dark-1080.webp')).toBe(true);
  });
});
