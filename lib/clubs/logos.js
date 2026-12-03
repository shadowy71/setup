/**
 * Club logos — the 17 organization marks shown on the clubs directory and
 * the club profile hero.
 *
 * Why this is a code-side table and not a database column: the logos are
 * platform assets reviewed once, not user content. The marks are hosted as
 * public Drive files (shared "anyone with the link — viewer") and referenced
 * as lh3.googleusercontent.com thumbnails, so each club's <img> loads
 * straight from Google's CDN — no application server in the path, nothing
 * to keep running, no environment variables.
 *
 * Current mappings use the user-reported visible logo pairings; source images
 * have not been independently reverified. Clubs
 * with an empty ID — or whose thumbnail fails to load — keep the
 * deterministic ClubMonogram fallback.
 *
 * src shape: https://lh3.googleusercontent.com/d/<FILE_ID>=w256
 * (256 px wide — sharp at 58/64 px display sizes even on 2× screens.)
 *
 * Replacing a mark: right-click the Drive file → Manage versions → Upload
 * new version keeps the ID. Registering a new file means a new ID: paste it
 * into the matching entry below and deploy.
 *
 * Alternative private setup: the repository also carries
 * `/api/public/club-logo/[slug]` (same-origin streaming from the private
 * Campus+ storage gateway — see docs/CLUB-LOGOS.md § "Private delivery").
 * It is intentionally not wired to the components; flip `clubLogoSrc` to
 * `/api/public/club-logo/<slug>` and register the files via
 * `npm run club-logos:register` to go back to fully private delivery.
 */

// Corrected by inverting the reported “club → logo currently shown” pairs.
// Marks without an identified source deliberately use the monogram fallback.
export const CLUB_LOGO_FILES = {
  ciesa: '', // No CIESA mark identified in the supplied pairings.
  aimsa: '1Lyox-3hgjqKs4u16bEzReovMKTdiJYef', // previously shown on Team Automatons
  etsa: '1nu1R9TB4_gVvKZnbX8GyFobJRKBJXuyS', // previously shown on Team Anantam
  cresa: '10jjrAxSf6abaFOuF7sB8ZVHTqMbbUpoz', // previously shown on Team Ambush
  itsa: '', // No ITSA mark identified in the supplied pairings.
  mesa: '1PQwfS8fcOLG_hOmB30tIh2mAuUY0t3hN', // previously shown on ETSA
  'gdg-campus': '16hYaVj5QMW_91b3xnd7uZAe6bNlq9nuC', // previously shown on CIESA
  'owasp-pccoe': '11hkEmc89PKGzvNnxDJh2R0LJ4Rz2GH9_', // previously shown on CRESA
  'acm-w-pccoe': '1T1bX3GPerXXBrBhmoGgcH0P-7uKn7Q7O', // previously shown on GDGC
  'acm-pccoe': '1p0BvI1yDxmOcbI_vRzvIOrO6EFQl46Lz', // previously shown on AIMSA
  'team-solarium': '16vqrvsJJ5cs84DmvToUx18GrhmFt9Cke', // previously shown on ITSA
  'team-ambush': '1yhZAcmE8Y-KDkAZYYsK-jtiln3sEmVmo', // previously shown on MESA
  'team-anantam': '1KKNar1JmPIrrGzMkxBMufDmYaY_QTM3E', // previously shown on OWASP
  'team-kratos-racing-electric': '1Nw0jJPoqzBgLvPKZCawWLvLvruz4MnBV', // previously shown on ACM-W
  'team-automatons': '18B4EljR9HAkwZzGYoHLb3URv0PHL66NZ', // previously shown on Team Solarium
  'team-maverick-india': '1aJ1RuK-WxOsiMEeHIsQwnyH_Z3NToJ_c', // previously shown on ACM
  'mlsc-pccoe': '1YidrmxXfIIgsp2bJYPMkaAv7KaJuYyX9', // previously shown on Team Kratos
};

export const CLUB_LOGO_SLUGS = Object.freeze(Object.keys(CLUB_LOGO_FILES));

const isWellFormedId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{10,200}$/.test(id);

/** Public Google thumbnail URL for a Drive file ID. */
export function clubLogoThumbnailUrl(fileId) {
  return `https://lh3.googleusercontent.com/d/${fileId}=w256`;
}

export function isClubLogoSlug(slug) {
  return typeof slug === 'string' && slug in CLUB_LOGO_FILES;
}

/** Pure table logic, exported for tests: configured = slug known + a real file ID present. */
export function clubLogoSrcFromMap(map, slug) {
  if (typeof slug !== 'string') return null;
  const fileId = map[slug];
  if (!isWellFormedId(fileId)) return null;
  return clubLogoThumbnailUrl(fileId);
}

/**
 * The public URL for a club's logo, or null when none is configured.
 * Always null-safe: callers fall back to ClubMonogram.
 */
export function clubLogoSrc(slug) {
  return clubLogoSrcFromMap(CLUB_LOGO_FILES, slug);
}

/** Server-side helper for the streaming route. Never exposed to the client. */
export function clubLogoFileId(slug) {
  const fileId = typeof slug === 'string' ? CLUB_LOGO_FILES[slug] : null;
  return isWellFormedId(fileId) ? fileId : null;
}
