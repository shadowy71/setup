import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BackgroundBeams } from '@/components/atmosphere/BackgroundBeams';

describe('parallax stars background', () => {
  it('renders deterministic decorative stars behind the existing beams', () => {
    const html = renderToStaticMarkup(React.createElement(BackgroundBeams));
    expect(html).toBe(renderToStaticMarkup(React.createElement(BackgroundBeams)));
    expect(html.indexOf('parallax-stars')).toBeLessThan(html.indexOf('background-beams__svg'));
    expect(html).toContain('parallax-stars__layer--small');
    expect(html).toContain('parallax-stars__layer--medium');
    expect(html).toContain('parallax-stars__layer--large');
    expect(html).toContain('aria-hidden="true"');
  });
  it('limits motion to fine pointers, respects reduced motion and stops it on timetable', () => {
    const css = readFileSync('app/styles/background-beams.css', 'utf8');
    expect(css).toContain('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    expect(css).toContain('body:has(.tt-shell) .parallax-stars__layer { animation: none; }');
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .parallax-stars__layer { animation: none; } }');
  });
});
