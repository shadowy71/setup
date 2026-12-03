import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FilterDisclosure } from '@/components/filters/FilterDisclosure';
import { CLUB_LOGO_FILES } from '@/lib/clubs/logos';

describe('compact discovery filters', () => {
  it('renders a closed keyboard-operable native disclosure and marks active filters', () => {
    const html = renderToStaticMarkup(React.createElement(FilterDisclosure, { active: true }, React.createElement('form', null, React.createElement('input', { name: 'q' }))));
    expect(html).toContain('<details class="filter-disclosure">');
    expect(html).toContain('<summary');
    expect(html).toContain('Active');
    expect(html).toContain('name="q"');
  });
  it('uses the reported previous-card logo IDs and falls back for unidentified marks', () => {
    expect(CLUB_LOGO_FILES).toMatchObject({
      'acm-w-pccoe': '1T1bX3GPerXXBrBhmoGgcH0P-7uKn7Q7O',
      'acm-pccoe': '1p0BvI1yDxmOcbI_vRzvIOrO6EFQl46Lz',
      'gdg-campus': '16hYaVj5QMW_91b3xnd7uZAe6bNlq9nuC',
      mesa: '1PQwfS8fcOLG_hOmB30tIh2mAuUY0t3hN',
      'team-solarium': '16vqrvsJJ5cs84DmvToUx18GrhmFt9Cke',
      'owasp-pccoe': '11hkEmc89PKGzvNnxDJh2R0LJ4Rz2GH9_',
      'team-maverick-india': '1aJ1RuK-WxOsiMEeHIsQwnyH_Z3NToJ_c',
      'team-kratos-racing-electric': '1Nw0jJPoqzBgLvPKZCawWLvLvruz4MnBV',
      cresa: '10jjrAxSf6abaFOuF7sB8ZVHTqMbbUpoz',
      etsa: '1nu1R9TB4_gVvKZnbX8GyFobJRKBJXuyS',
      aimsa: '1Lyox-3hgjqKs4u16bEzReovMKTdiJYef',
      'mlsc-pccoe': '1YidrmxXfIIgsp2bJYPMkaAv7KaJuYyX9',
      'team-automatons': '18B4EljR9HAkwZzGYoHLb3URv0PHL66NZ',
      'team-ambush': '1yhZAcmE8Y-KDkAZYYsK-jtiln3sEmVmo',
      'team-anantam': '1KKNar1JmPIrrGzMkxBMufDmYaY_QTM3E',
      ciesa: '', itsa: '',
    });
  });
});
