import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { selectClubs } from '@/lib/explore/campus-discovery';
const read = (p) => readFileSync(p, 'utf8');
describe('explore and motion refinement', () => {
  it('submits search via the accessible icon and selects four real clubs', () => {
    const page = read('app/(shell)/(app)/explore/page.js');
    expect(page).toContain('aria-label="Search Campus+"');
    expect(page).toContain('clubs={selectClubs(clubs, 4)}');
    expect(page).not.toContain('discover-search__submit');
    expect(selectClubs(Array.from({ length: 5 }, (_, i) => ({ slug: `${i}`, club_category: `${i}` })), 4)).toHaveLength(4);
    expect(read('components/explore/CampusDiscovery.js')).toContain('<ClubCardSwap clubs={clubs} />');
  });
  it('keeps motion short and respects reduced motion', () => {
    expect(read('app/styles/home.css')).not.toContain('animation: home-feed-arrive');
    expect(read('app/styles/home-dashboard.css')).toContain('stream-slot[data-newly-created=');
    expect(read('components/posts/ReactionBar.js')).toContain("(prefers-reduced-motion: no-preference)");
    expect(read('components/layout/ShellFrame.js')).toContain("(prefers-reduced-motion: no-preference)");
  });
});
