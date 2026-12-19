import { wrappedData as data } from '@/lib/wrapped/data';
import { wrappedPalette as palette } from '@/lib/wrapped/palette';
const fmt = (n) => n.toLocaleString('en-IN');
export function shareCardData(id) {
  switch (id) {
    case 'community': return { eyebrow: 'THE COMMUNITY', title: fmt(data.signup.total.value), lines: ['registered accounts', ...data.signup.months.map((month) => `${month.label} · ${fmt(month.value)}`), 'December is partial · through 19 Dec IST'] };
    case 'traffic': return { eyebrow: 'THE CAMPUS SHOWED UP', title: fmt(data.traffic.visitors.value), lines: ['visitors', `${fmt(data.traffic.views.value)} page views`, '30-day snapshot · captured 16 Dec 2026'] };
    case 'timetable': return { eyebrow: 'THE TIMETABLE TAKEOVER', title: fmt(data.screenshotRoutes[0].value), lines: ['timetable visitors', `Division O · ${fmt(data.screenshotRoutes[1].value)} visitors`, `Division P · ${fmt(data.screenshotRoutes[2].value)} visitors`, '30-day snapshot · captured 16 Dec 2026'] };
    case 'momentum': return { eyebrow: 'THE MOMENTUM', title: 'AN IDEA', lines: ['STARTED MOVING.', `${fmt(data.signup.total.value)} registered accounts · through 19 Dec`, `${fmt(data.traffic.visitors.value)} visitors · separate 30-day snapshot`] };
    default: return { eyebrow: 'CAMPUS+ WRAPPED', title: 'THE FIRST', lines: ['CHAPTER.', 'Three months. One campus.', 'A thousand little moments.'] };
  }
}
export async function makeShareCard(id) {
  const card = shareCardData(id);
  await document.fonts?.ready;
  const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1920;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Image export is not supported');
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1920); gradient.addColorStop(0, palette.background); gradient.addColorStop(0.6, palette.middle); gradient.addColorStop(1, palette.deep);
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = 'rgba(164,211,244,.28)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(1080, 700, 300 + i * 100, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = palette.accent; ctx.font = '600 34px sans-serif'; ctx.fillText('CAMPUS+  /  WRAPPED 2026', 80, 140);
  ctx.fillStyle = palette.pale; ctx.font = '500 33px sans-serif'; ctx.fillText(card.eyebrow, 80, 610);
  ctx.fillStyle = palette.title; ctx.font = 'bold 150px sans-serif'; ctx.fillText(card.title, 70, 810, 940);
  ctx.font = '600 57px sans-serif'; card.lines.forEach((line, i) => { ctx.fillStyle = i === 0 ? palette.subtitle : palette.copy; ctx.font = i === 0 ? '600 57px sans-serif' : '32px sans-serif'; ctx.fillText(line, 80, 920 + i * 83, 920); });
  ctx.fillStyle = palette.muted; ctx.font = '30px sans-serif'; ctx.fillText('THE FIRST CHAPTER  /  pccoe.in/wrapped', 80, 1740);
  ctx.font = '24px sans-serif'; ctx.fillText('Independent student initiative · not officially affiliated with PCCOE', 80, 1800, 920);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create image')), 'image/png'));
}
export function downloadCard(blob) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'campus-plus-wrapped.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
