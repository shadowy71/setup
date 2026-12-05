import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('event page presentation', () => {
  it('shares the discovery page header treatment and compacts filters', () => {
    const css = readFileSync('app/styles/experience-pages.css', 'utf8');
    const page = readFileSync('app/(shell)/(public)/campus/events/page.js', 'utf8');
    for (const group of ['public', 'app']) {
      expect(readFileSync(`app/(shell)/(${group})/campus/events/layout.js`, 'utf8')).toContain('event-page-theme');
    }
    expect(css).toContain('.event-page-theme) .page-head');
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(page).toContain('className="event-filter-grid"');
    expect(page).toContain('<details className="event-filters">');
    expect(page).toContain('{activeCount} active');
    expect(page).toContain('name="club"');
    expect(page).toContain('name="category"');
    expect(page).toContain('name="source"');
  });
  it('keeps image headers only on Campus and Communities', () => {
    const css = readFileSync('app/styles/experience-pages.css', 'utf8');
    const section = css.split('/* Illustrated signage')[1].split('/* Surfaces have')[0];
    expect(section).toContain('.campus-experience--campus');
    expect(section).toContain('.campus-experience--communities');
    expect(section).toContain('campus-atrium.webp');
    for (const page of ['explore', 'clubs', 'market']) {
      expect(section).not.toContain(`.campus-experience--${page}`);
    }
    expect(section).not.toContain('campus-market.webp');
  });
  it('restores the original timetable navigation buttons', () => {
    const layout = readFileSync('app/timetable/layout.js', 'utf8');
    expect(layout).toContain('mt-8 flex flex-wrap gap-3 text-sm font-semibold');
    expect(layout).toContain('border border-line px-4 py-2');
    expect(layout).not.toContain('tt-nav__link');
  });
});
