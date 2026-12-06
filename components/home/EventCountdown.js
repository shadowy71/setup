'use client';
import { useEffect, useState } from 'react';

// Events store a date and a wall-clock time in campus time (IST, UTC+05:30).
export function eventCountdown(date, time, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !Number.isFinite(now)) return null;
  const day = Date.parse(`${date}T00:00:00+05:30`);
  if (!Number.isFinite(day) || new Date(day + 19800000).toISOString().slice(0, 10) !== date) return null;
  const localDay = Math.floor((now + 19800000) / 86400000);
  const eventDay = Math.floor((day + 19800000) / 86400000);
  const days = eventDay - localDay;
  if (days < 0) return null;
  if (days === 0 && time && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)) {
    const start = Date.parse(`${date}T${time.length === 5 ? `${time}:00` : time}+05:30`);
    const minutes = Math.ceil((start - now) / 60000);
    if (minutes <= 0) return null;
    if (minutes < 60) return `Starts in ${minutes} min`;
    if (minutes < 180) return `Starts in ${Math.ceil(minutes / 60)} hr`;
  }
  if (days === 0) return 'Starts today';
  if (days === 1) return 'Starts tomorrow';
  return days <= 7 ? `Starts in ${days} days` : null;
}

export function EventCountdown({ date, time }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, []);
  const label = eventCountdown(date, time, now);
  return label ? <span className="home-event-countdown" title="Based on India Standard Time">{label}</span> : null;
}
