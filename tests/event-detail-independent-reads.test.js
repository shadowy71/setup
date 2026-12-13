import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('starts public event and session reads together without bypassing private access checks', () => {
  const page = readFileSync('app/(shell)/(public)/campus/events/[id]/page.js', 'utf8');
  expect(page).toContain('Promise.all([getPublicEventById(id), getCurrentUser()])');
  const gate = page.indexOf("if (event.status !== 'published' && !isStaff && !isCreator && !isEventTeam) notFound()");
  expect(gate).toBeGreaterThan(0);
  expect(page.indexOf('const [ticketInfo, linkedClub, related] = await Promise.all', gate)).toBeGreaterThan(gate);
  expect(page).toContain('const [settingsResult, ticketResult, organizerResult] = await Promise.all');
});
