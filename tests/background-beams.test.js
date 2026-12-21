import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (rel) => readFileSync(join(root, rel), 'utf8');

describe('background beams ambience & quick navigation upgrades', () => {
  it('mounts BackgroundBeams globally in RootLayout without overriding the base dark/light palettes', () => {
    const layout = read('app/layout.js');
    const beams = read('components/atmosphere/BackgroundBeams.js');
    const beamsCss = read('app/styles/background-beams.css');
    const globals = read('app/globals.css');

    expect(layout).toContain("import { BackgroundBeams } from '@/components/atmosphere/BackgroundBeams'");
    expect(layout).toContain('<BackgroundBeams />');

    expect(beams).toContain('fixed inset-0 pointer-events-none z-0');
    expect(beams).toContain('aria-hidden="true"');
    expect(beams).toContain('Array.from({ length: 48 }');
    expect(beams).not.toContain('bg-neutral-950');

    expect(globals).toContain("@custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));");
    expect(globals).toContain("@import './styles/background-beams.css';");

    expect(beamsCss).toContain('--beam-opacity: 0.18');
    expect(beamsCss).toContain('--beam-opacity: 0.45');
    expect(beamsCss).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('elevates interactive shell containers, feed items, and cards to z-10 above the z-0 beams', () => {
    const shellFiles = [
      'components/layout/GalacticIntro.js',
      'components/layout/AppShell.js',
      'components/layout/ShellFrame.js',
      'components/layout/PublicShell.js',
      'components/layout/PublicFrame.js',
      'components/ui/surfaces.js',
      'components/posts/PostCard.js',
      'components/content/ContentCard.js',
      'components/home/StreamItem.js',
      'components/home/HomeFeatureTiles.js',
    ];

    for (const file of shellFiles) {
      expect(read(file)).toContain('relative z-10');
    }

    expect(read('app/styles/night.css')).toMatch(/\.shell-root\s*\{[\s\S]*z-index:\s*10;/);
  });

  it('applies soft translucent container surfaces with backdrop blur for dark and light modes', () => {
    const aurora = read('app/styles/aurora.css');
    const dashboard = read('app/styles/home-dashboard.css');
    const shellFrame = read('app/styles/shell-frame.css');

    // Surfaces are no longer tinted with raw `rgb(255 255 255 / 0.02|0.4)`
    // literals: every plate resolves through the glass ladder in tokens.css,
    // so a theme change moves one value instead of a dozen scattered alphas.
    const tokens = read('app/tokens.css');
    expect(tokens).toContain('--cp-glass-surface-tint');
    expect(tokens).toContain('--glass-surface-blur');
    expect(tokens).toContain('--glass-floating-blur');
    expect(tokens).toContain(":root[data-theme='dark']");

    // Cards inherit the glass ladder rather than declaring their own tint.
    expect(aurora).toContain('.card');
    expect(aurora).toContain('backdrop-filter');

    expect(dashboard).toContain(":root[data-theme='dark'] .home-stage .stream-card");
    expect(dashboard).toContain(":root[data-theme='light'] .home-stage .stream-card");
    expect(dashboard).toContain('glass-surface-tint');

    // The rail samples at every width; it used to blur only above 1024px and
    // paint a flat plate below that.
    expect(shellFrame).toContain('backdrop-filter: var(--glass-floating-blur)');
  });

  it('styles all six Quick Navigation tiles with dark/light micro-gradients and animated 19px icons', () => {
    const tilesJsx = read('components/home/HomeFeatureTiles.js');
    const dashboard = read('app/styles/home-dashboard.css');

    expect(tilesJsx).not.toContain('transition-all');
    expect(tilesJsx).toContain('<Icon name={tile.icon} size={19}');
    expect(dashboard).toContain('transition: transform 200ms ease, color 200ms ease');

    for (const tone of ['noticeboard', 'events', 'timetable', 'clubs', 'market', 'gigs']) {
      expect(dashboard).toContain(`:root[data-theme='dark'] .home-stage .feature-tile--${tone}`);
      expect(dashboard).toContain(`:root[data-theme='dark'] .home-stage .feature-tile--${tone}:hover`);
      expect(dashboard).toContain(`:root[data-theme='light'] .home-stage .feature-tile--${tone}`);
      expect(dashboard).toContain(`:root[data-theme='light'] .home-stage .feature-tile--${tone}:hover`);
    }
  });
});

describe('ambient motion', () => {
  it('moves the beam layer without animating individual SVG paths and respects reduced motion', () => {
    const css = read('app/styles/background-beams.css');
    expect(css).toContain('animation: background-beams-drift 24s');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(css).toContain('translate3d');
    expect(css.split('@media (prefers-reduced-motion: reduce)')[0]).not.toMatch(/\.background-beams__trail\s*\{[^}]*animation:/);
  });

  it('runs the comet lines as composited streaks, not a frozen dash or a repainting dashoffset loop', () => {
    const beams = read('components/atmosphere/BackgroundBeams.js');
    const css = read('app/styles/background-beams.css');

    // Runners reuse the original comet timings/gradients and enter from the
    // north-west edges the beams travel away from.
    expect(beams).toContain('background-beams__runner--${grad}');
    expect(beams).toContain("'--runner-dur': dur");
    expect(beams).toContain("'--runner-delay': delay");
    expect(beams).toContain("'--runner-left': left");
    expect(beams).toContain("'--runner-top': top");

    // Travel is transform/opacity only (compositor-friendly); the frozen SVG
    // dashoffset stays a static custom property and is never animated.
    expect(css).toContain('animation: background-beams-runner var(--runner-dur, 14s) linear infinite');
    expect(css).toContain('@keyframes background-beams-runner');
    expect(css).toContain('translate3d(-38vmin, -38vmin, 0)');
    expect(css).toContain('translate3d(138vmin, 138vmin, 0)');
    expect(css).toContain('stroke-dashoffset: var(--beam-static, 0.6);');
    expect(css.split('@media (prefers-reduced-motion: reduce)')[0])
      .not.toMatch(/\.background-beams__trail\s*\{[^}]*animation:\s*background-beams-runner/);

    // The parked freeze-frame trails show only as the reduced-motion
    // fallback; everywhere else the runners carry the effect. The
    // timetable parks runner motion like the other backdrop layers.
    expect(css).toContain('.background-beams__trails,');
    const reduced = css.split('@media (prefers-reduced-motion: reduce)')[1].split('/* Adapted from')[0];
    expect(reduced).toContain('.background-beams__trails');
    expect(reduced).toContain('.background-beams__runners');
    expect(css).toContain('body:has(.tt-shell) .background-beams__runners');
  });
});
