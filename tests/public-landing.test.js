import { describe, expect, it } from 'vitest';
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
