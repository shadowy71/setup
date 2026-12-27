import localFont from 'next/font/local';
import { EventQr } from '@/components/media/EventQr';
import './pass-acrylic.css';

/* Archivo variable (wdth 62.5–125, wght 100–900) — the expanded heavy display
   face the pass is built from. OFL 1.1, self-hosted in app/fonts like the
   other app faces; the width axis is driven per-element via
   font-variation-settings in pass-acrylic.css. */
const display = localFont({
  src: '../../app/fonts/Archivo-VF-wdth-wght.ttf',
  weight: '100 900',
  display: 'swap',
  adjustFontFallback: false,
});

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  const top = (parts[0]?.[0] || '·').toUpperCase();
  const bottom = parts.length > 1 ? (parts[parts.length - 1][0] || '·').toUpperCase() : '·';
  return { top, bottom };
}

/** "18:30:00" -> { h: 6, m: "30", meridiem: "PM" } (12-hour, 12 not 0). */
function clock12(time) {
  if (!time) return null;
  const [h, m] = String(time).split(':').map(Number);
  if (Number.isNaN(h)) return null;
  return { h: h % 12 === 0 ? 12 : h % 12, m: String(m ?? 0).padStart(2, '0'), meridiem: h < 12 ? 'AM' : 'PM' };
}

/**
 * The acrylic event pass, wired to the real pass route's data shape:
 * event (title, starts_on, start_time, end_time, location), the attendee
 * name, the credential (QR payload + manual code) and check-in status.
 *
 * Server-rendered and static on purpose: the pass is print-first. The
 * composition follows the acrylic reference: a black top half dominated by
 * the initials chips and the title, and a clear glass bottom half whose
 * single statement is the date — white etched lettering on silver glass.
 * The credential QR sits small in the glass corner, like a stamped label.
 */
export function EventPassAcrylic({ event, attendee, credential, checkedInAt, qrDataUrl }) {
  const { top, bottom } = initials(attendee);
  const start = clock12(event.startTime);
  const end = clock12(event.endTime);
  const timeLabel = start
    ? `${start.h}:${start.m} ${start.meridiem}${end ? ` – ${end.h}:${end.m} ${end.meridiem}` : ''}`
    : 'See event details';
  const [y, mo, d] = String(event.startsOn).split('-').map(Number);
  const month = new Date(Date.UTC(y, mo - 1, 1)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }).toUpperCase();
  const day = String(d).padStart(2, '0');
  const hour = start ? String(start.h).padStart(2, '0') : '--';
  const status = checkedInAt ? 'Checked in' : 'Confirmed';
  // Short titles get the hero scale; long ones step down so they still fit.
  const titleClass = `apx-pass__h2 ${display.className}${String(event.title).length > 14 ? ' apx-pass__h2--sm' : ''}`;

  return (
    <article className="apx-pass" aria-label="Event admission pass">
      <div className="apx-pass__dark">
        <div className="apx-pass__head">
          <div className="apx-digits" aria-hidden="true">
            <span className={`apx-chip apx-chip--solid ${display.className}`}>{top}</span>
            <span className={`apx-chip apx-chip--line ${display.className}`}>{bottom}</span>
          </div>
          <h2 className={titleClass}>{event.title}</h2>
        </div>
        <div className="apx-pass__meta">
          <div>
            <span className="apx-pass__label">Location</span>
            <p>{event.location || 'See event details'}</p>
          </div>
          <div className="apx-pass__meta-right">
            <span className="apx-pass__label">Time</span>
            <p>
              {timeLabel}
              <br />
              <span className="apx-pass__status">{status}</span>
            </p>
          </div>
        </div>
      </div>
      <div className="apx-pass__clear">
        <div className="apx-date">
          <div className="apx-digits" aria-hidden="true">
            <span className={`apx-chip apx-chip--ghost ${display.className}`}>{hour}</span>
            <span className={`apx-chip apx-chip--ghost ${display.className}`}>{day}</span>
          </div>
          <div className="apx-date__titles">
            <h3 className={`apx-date__small ${display.className}`}>{start ? start.meridiem : ''}</h3>
            <h3 className={`apx-date__large ${display.className}`}>{month}</h3>
          </div>
        </div>
        <div className="apx-qr">
          <span className="apx-qr__plate">
            <EventQr dataUrl={qrDataUrl} />
          </span>
          <span className="apx-qr__code" title={credential}>{credential}</span>
        </div>
      </div>
      <span className="apx-split" aria-hidden="true" />
    </article>
  );
}
